// ===================================================================
// model-viewer.d.ts — TypeScript declarations for <model-viewer> web component
// ===================================================================
declare namespace JSX {
  interface IntrinsicElements {
    'model-viewer': React.DetailedHTMLProps<
      React.HTMLAttributes<HTMLElement> & {
        src?: string;
        'ios-src'?: string;
        poster?: string;
        alt?: string;
        ar?: boolean | string;
        'ar-modes'?: string;
        'ar-scale'?: string;
        'ar-placement'?: string;
        'camera-controls'?: boolean | string;
        'touch-action'?: string;
        'environment-image'?: string;
        'shadow-intensity'?: string;
        'shadow-softness'?: string;
        'auto-rotate'?: boolean | string;
        'auto-rotate-delay'?: string;
        'rotation-per-second'?: string;
        loading?: string;
        reveal?: string;
        'interaction-prompt'?: string;
        'camera-orbit'?: string;
        'min-camera-orbit'?: string;
        'max-camera-orbit'?: string;
        'field-of-view'?: string;
        'exposure'?: string;
        style?: React.CSSProperties;
      },
      HTMLElement
    >;
  }
}
