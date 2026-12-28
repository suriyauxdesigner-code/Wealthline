"use client";

import * as React from "react";
import { createBridge } from "./bridge";
import { mount } from "./engine";
import "./engine.css";

let started = false;

/** The frame the screens draw into. They manage their own contents from here. */
export function Wealthline() {
  React.useEffect(() => {
    if (started) return;
    started = true;
    let app: ReturnType<typeof mount> | null = null;
    app = mount(createBridge((text) => app?.toast(text)));
  }, []);
  return (
    <main className="stage">
      <div className="phone" id="phone">
        <div className="app" id="app">
          <div id="stack" />
          <nav id="nav" hidden />
          <div id="over" />
          <div id="toast" role="status" />
          <div id="banner" />
          <div id="boot" />
        </div>
      </div>
    </main>
  );
}
