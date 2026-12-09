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
  /** Full motion: build the scrubbed scene. */
  setup(section: HTMLElement): ChapterScene;
  /** Reduced motion / no pin: static frame. */
  setupStatic?(section: HTMLElement): void;
  /** Work the loader should wait for (first chapter only). */
  preload?(section: HTMLElement, onProgress: (p: number) => void): Promise<void>;
}
