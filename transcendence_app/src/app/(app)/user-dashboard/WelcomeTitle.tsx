"use client";
import { useRef, useState, useLayoutEffect } from "react";

/* 
  WelcomeTitle component
  Displays a welcome message with the user's name
  If the username overflows the container, it shows a generic welcome message
*/
export function WelcomeTitle({ username }: { username: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const checkOverflow = () => {
      setOverflows(el.scrollWidth > el.clientWidth);
    };
    checkOverflow();
    const resizeObserver = new ResizeObserver(() => {
      checkOverflow();
    });
    resizeObserver.observe(el);
    return () => {
      resizeObserver.disconnect();
    };
  }, [username]);

  return (
    <h1
      ref={ref}
      className="w-full overflow-hidden whitespace-nowrap text-4xl font-bold text-gray-900"
    >
      {overflows ? "Welcome!" : `Welcome, ${username}!`}
    </h1>
  );
}
