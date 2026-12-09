export interface ChapterScene {
  /** Scrubbed by the pin. Optional: some chapters only use onProgress. */
  timeline?: GSAPTimeline;
  /** 0..1 progress through the pin, every scroll tick. */
  onProgress?: (p: number) => void;
  /** Called when the chapter is within ~2 viewports: start lazy loading. */
  onNear?: () => void;
  /** Called when the chapter is far away: free memory. */
  onFar?: () => void;
}

export interface Chapter {
  id: string;
  /** Pin length in viewport heights (desktop; mobile is shortened by vhToPx). 0 = not pinned. */
  pinVh: number;
  /** Pin length in px, computed (overrides pinVh), e.g. the width of a horizontal track. */
  pinPx?: () => number;
  /** Element to pin, if not the section itself (C4 + C5 share one pinned stage for the match cut). */
  pinTarget?: string;
  /** Reduced motion: the scene is still built, then frozen at this timeline progress. Default 1. */
  staticAt?: number;
  /** Build the scene. In reduced motion it is frozen at `staticAt`; ambient loops must check `motion`. */
  setup(section: HTMLElement): ChapterScene;
  /** Reduced motion / no pin: static frame. */
  setupStatic?(section: HTMLElement): void;
  /** Work the loader should wait for (first chapter only). */
  preload?(section: HTMLElement, onProgress: (p: number) => void): Promise<void>;
}
