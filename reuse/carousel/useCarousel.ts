import { useCallback, useState } from "react";

type UseCarouselOptions = {
  initialIndex?: number;
  wrap?: boolean;
};

export function useCarousel(
  length: number,
  { initialIndex = 0, wrap = true }: UseCarouselOptions = {},
) {
  const [activeIndex, setActiveIndex] = useState(() => {
    if (length <= 0) {
      return 0;
    }

    return Math.min(Math.max(initialIndex, 0), length - 1);
  });

  const goTo = useCallback(
    (index: number) => {
      if (length <= 0) {
        return;
      }

      if (wrap) {
        const nextIndex = ((index % length) + length) % length;
        setActiveIndex(nextIndex);
        return;
      }

      setActiveIndex(Math.min(Math.max(index, 0), length - 1));
    },
    [length, wrap],
  );

  const next = useCallback(() => {
    goTo(activeIndex + 1);
  }, [activeIndex, goTo]);

  const previous = useCallback(() => {
    goTo(activeIndex - 1);
  }, [activeIndex, goTo]);

  return {
    activeIndex,
    isFirst: activeIndex === 0,
    isLast: length <= 0 || activeIndex === length - 1,
    goTo,
    next,
    previous,
  };
}