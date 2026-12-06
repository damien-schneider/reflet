use std::{
    net::{TcpStream, ToSocketAddrs},
    process::ExitCode,
    rc::Rc,
    thread,
    time::Duration,
};

#[cfg(target_os = "macos")]
use tao::platform::macos::{ActivationPolicy, EventLoopExtMacOS, WindowBuilderExtMacOS};
use tao::{
    dpi::{LogicalPosition, LogicalSize},
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop, EventLoopBuilder, EventLoopProxy},
    monitor::MonitorHandle,
    window::WindowBuilder,
};
use wry::WebViewBuilder;

const TITLE: &str = "Reflet Live";
const RIGHT_MARGIN: f64 = 24.0;
const TOP_MARGIN: f64 = 40.0;
const HUB_CHECK_INTERVAL: Duration = Duration::from_secs(1);
const HUB_CONNECT_TIMEOUT: Duration = Duration::from_millis(500);
const HUB_MISSES_BEFORE_EXIT: u32 = 3;

enum ShellEvent {
    Close,
}

struct Options {
    size: LogicalSize<f64>,
    url: String,
}

const USAGE: &str = "usage: reflet-live-shell <url> <width> <height>";

fn dimension(value: Option<String>) -> Option<f64> {
    value?
        .parse::<f64>()
        .ok()
        .filter(|number| number.is_finite() && *number > 0.0)
}

/// The size comes from the caller (the SDK's `LIVE_DIAL_WINDOW`), so the shell
/// keeps no defaults of its own that could drift from the page it hosts.
fn parse_options(mut args: impl Iterator<Item = String>) -> Option<Options> {
    let url = args.next().filter(|value| !value.is_empty())?;
    let width = dimension(args.next())?;
    let height = dimension(args.next())?;
    Some(Options {
        size: LogicalSize::new(width, height),
        url,
    })
}

fn hub_address(url: &str) -> Option<String> {
    let (scheme, rest) = url.split_once("://")?;
    let authority = rest.split(['/', '?', '#']).next()?;
    if authority.is_empty() {
        return None;
    }
    let has_port = authority.rsplit_once(':').is_some_and(|(_, port)| {
        !port.is_empty() && port.bytes().all(|byte| byte.is_ascii_digit())
    });
    if has_port {
        return Some(authority.to_owned());
    }
    let port = if scheme.eq_ignore_ascii_case("https") {
        443
    } else {
        80
    };
    Some(format!("{authority}:{port}"))
}

fn hub_reachable(address: &str) -> bool {
    address.to_socket_addrs().is_ok_and(|mut candidates| {
        candidates
            .any(|candidate| TcpStream::connect_timeout(&candidate, HUB_CONNECT_TIMEOUT).is_ok())
    })
}

/// Returns once `hub_answers` fails this many times in a row. A hub that never
/// answers counts too: the window has no title bar, Dock icon or menu, so it
/// must not outlive a hub that stopped before the first check.
fn wait_for_hub_to_stop(mut hub_answers: impl FnMut() -> bool) {
    let mut misses = 0;
    while misses < HUB_MISSES_BEFORE_EXIT {
        if hub_answers() {
            misses = 0;
        } else {
            misses += 1;
        }
    }
}

fn close_when_hub_stops(address: String, proxy: EventLoopProxy<ShellEvent>) {
    thread::spawn(move || {
        wait_for_hub_to_stop(|| {
            thread::sleep(HUB_CHECK_INTERVAL);
            hub_reachable(&address)
        });
        let _ = proxy.send_event(ShellEvent::Close);
    });
}

/// The monitor under the pointer, so the window opens on the screen the user is
/// working on rather than always on the primary one.
fn active_monitor(event_loop: &EventLoop<ShellEvent>) -> Option<MonitorHandle> {
    let primary = event_loop.primary_monitor()?;
    let under_cursor = event_loop.cursor_position().ok().and_then(|cursor| {
        let point: LogicalPosition<f64> = cursor.to_logical(primary.scale_factor());
        event_loop.monitor_from_point(point.x, point.y)
    });
    Some(under_cursor.unwrap_or(primary))
}

fn top_right(
    event_loop: &EventLoop<ShellEvent>,
    size: LogicalSize<f64>,
) -> Option<LogicalPosition<f64>> {
    let monitor = active_monitor(event_loop)?;
    let scale = monitor.scale_factor();
    let origin: LogicalPosition<f64> = monitor.position().to_logical(scale);
    let extent: LogicalSize<f64> = monitor.size().to_logical(scale);
    Some(LogicalPosition::new(
        origin.x + extent.width - size.width - RIGHT_MARGIN,
        origin.y + TOP_MARGIN,
    ))
}

fn main() -> ExitCode {
    let Some(options) = parse_options(std::env::args().skip(1)) else {
        eprintln!("{USAGE}");
        return ExitCode::from(2);
    };

    #[cfg_attr(not(target_os = "macos"), allow(unused_mut))]
    let mut event_loop = EventLoopBuilder::<ShellEvent>::with_user_event().build();
    #[cfg(target_os = "macos")]
    event_loop.set_activation_policy(ActivationPolicy::Accessory);

    let mut builder = WindowBuilder::new()
        .with_title(TITLE)
        .with_inner_size(options.size)
        .with_decorations(false)
        .with_transparent(true)
        .with_always_on_top(true)
        .with_visible_on_all_workspaces(true)
        .with_resizable(false);
    if let Some(position) = top_right(&event_loop, options.size) {
        builder = builder.with_position(position);
    }
    #[cfg(target_os = "macos")]
    let builder = builder.with_has_shadow(false);

    let window = match builder.build(&event_loop) {
        Ok(window) => Rc::new(window),
        Err(error) => {
            eprintln!("reflet-live-shell: could not create the window: {error}");
            return ExitCode::FAILURE;
        }
    };

    let drag_target = Rc::clone(&window);
    let close_proxy = event_loop.create_proxy();
    let webview = WebViewBuilder::new()
        .with_url(&options.url)
        .with_transparent(true)
        .with_accept_first_mouse(true)
        .with_ipc_handler(move |request| match request.body().as_str() {
            "drag" => {
                let _ = drag_target.drag_window();
            }
            "close" => {
                let _ = close_proxy.send_event(ShellEvent::Close);
            }
            _ => {}
        })
        .build(&window);
    let webview = match webview {
        Ok(webview) => webview,
        Err(error) => {
            eprintln!("reflet-live-shell: could not create the web view: {error}");
            return ExitCode::FAILURE;
        }
    };

    if let Some(address) = hub_address(&options.url) {
        close_when_hub_stops(address, event_loop.create_proxy());
    }

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        let _ = (&window, &webview);
        if let Event::UserEvent(ShellEvent::Close)
        | Event::WindowEvent {
            event: WindowEvent::CloseRequested,
            ..
        } = event
        {
            *control_flow = ControlFlow::Exit;
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(values: &[&str]) -> impl Iterator<Item = String> {
        values
            .iter()
            .map(|value| (*value).to_owned())
            .collect::<Vec<_>>()
            .into_iter()
    }

    fn checks_until_stop(answers: &[bool]) -> usize {
        let mut calls = 0;
        wait_for_hub_to_stop(|| {
            let answer = answers.get(calls).copied().unwrap_or(false);
            calls += 1;
            answer
        });
        calls
    }

    #[test]
    fn stops_when_the_hub_never_answers() {
        assert_eq!(checks_until_stop(&[]), 3);
    }

    #[test]
    fn an_answer_resets_the_misses() {
        assert_eq!(checks_until_stop(&[false, false, true]), 6);
    }

    #[test]
    fn reads_the_hub_address_from_the_window_url() {
        assert_eq!(
            hub_address("http://127.0.0.1:4317/live?x=1").as_deref(),
            Some("127.0.0.1:4317")
        );
        assert_eq!(
            hub_address("https://live.example").as_deref(),
            Some("live.example:443")
        );
        assert_eq!(hub_address("not a url"), None);
    }

    #[test]
    fn requires_a_url_and_a_positive_size() {
        let options = parse_options(args(&["http://127.0.0.1:4317/", "248", "340"]));
        assert!(options.is_some_and(|options| options.size == LogicalSize::new(248.0, 340.0)));
        assert!(parse_options(args(&["http://127.0.0.1:4317/", "248"])).is_none());
        assert!(parse_options(args(&["http://127.0.0.1:4317/", "0", "340"])).is_none());
        assert!(parse_options(args(&["", "248", "340"])).is_none());
    }
}
