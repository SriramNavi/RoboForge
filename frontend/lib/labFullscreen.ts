"use client";

export function lockLabViewport() {
  const html = document.documentElement;
  const body = document.body;
  const previous = {
    htmlOverflow: html.style.overflow,
    htmlOverscrollBehavior: html.style.overscrollBehavior,
    bodyHeight: body.style.height,
    bodyOverflow: body.style.overflow,
    bodyOverscrollBehavior: body.style.overscrollBehavior,
    bodyWidth: body.style.width,
  };

  html.style.overflow = "hidden";
  html.style.overscrollBehavior = "none";
  body.style.overflow = "hidden";
  body.style.height = "100dvh";
  body.style.width = "100vw";
  body.style.overscrollBehavior = "none";

  return () => {
    html.style.overflow = previous.htmlOverflow;
    html.style.overscrollBehavior = previous.htmlOverscrollBehavior;
    body.style.overflow = previous.bodyOverflow;
    body.style.height = previous.bodyHeight;
    body.style.width = previous.bodyWidth;
    body.style.overscrollBehavior = previous.bodyOverscrollBehavior;
  };
}
