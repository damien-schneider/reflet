import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

HTMLElement.prototype.scrollTo = vi.fn();
// jsdom runs no animations; Control UI's track highlight asks for them.
Element.prototype.getAnimations = () => [];

afterEach(cleanup);
