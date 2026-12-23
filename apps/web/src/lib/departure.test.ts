import { beforeEach, describe, expect, it, vi } from "vitest";
import { announceDeparture, chosenAddress, onDeparture } from "@/lib/departure";

const arrive = (address: string) =>
  window.history.replaceState(null, "", address);

beforeEach(() => {
  announceDeparture("/dashboard/acme/surveys");
  arrive("/dashboard/acme/surveys");
});

describe("onDeparture", () => {
  it("hears of the next page before it is there, once", () => {
    const onLeave = vi.fn();
    onDeparture(onLeave);
    announceDeparture("/dashboard/acme/roadmap");
    announceDeparture("/dashboard/acme/inbox");
    expect(onLeave).toHaveBeenCalledOnce();
  });

  it("does not take a filter for another page", () => {
    const onLeave = vi.fn();
    onDeparture(onLeave);
    announceDeparture("/dashboard/acme/surveys?status=draft");
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("hears of the way back, where the address is there first", () => {
    const onLeave = vi.fn();
    onDeparture(onLeave);
    arrive("/dashboard/acme/roadmap");
    announceDeparture(window.location.href);
    expect(onLeave).toHaveBeenCalledOnce();
  });

  it("says nothing to somebody who stopped listening", () => {
    const onLeave = vi.fn();
    onDeparture(onLeave)();
    announceDeparture("/dashboard/acme/roadmap");
    expect(onLeave).not.toHaveBeenCalled();
  });
});

describe("chosenAddress", () => {
  it("is the page that is on its way, then the one that is there", () => {
    expect(chosenAddress().pathname).toBe("/dashboard/acme/surveys");
    announceDeparture("/dashboard/acme/roadmap?tag=api");
    expect(chosenAddress().pathname).toBe("/dashboard/acme/roadmap");
    expect(chosenAddress().search).toBe("?tag=api");
    arrive("/dashboard/acme/roadmap?tag=api");
    expect(chosenAddress().pathname).toBe("/dashboard/acme/roadmap");
    arrive("/dashboard/acme/roadmap?tag=billing");
    expect(chosenAddress().search).toBe("?tag=billing");
  });
});
