declare global {
  namespace JSX {

    interface ElementChildrenAttribute {
      children: unknown;
    }

    /* -------------------------- Events (camelCase) -------------------------- */

    interface DOMEvents<T extends EventTarget = Element> {
      // Mouse
      onClick?: (e: MouseEvent & { currentTarget: T }) => void;
      onDblClick?: (e: MouseEvent & { currentTarget: T }) => void;
      onMouseDown?: (e: MouseEvent & { currentTarget: T }) => void;
      onMouseUp?: (e: MouseEvent & { currentTarget: T }) => void;
      onMouseMove?: (e: MouseEvent & { currentTarget: T }) => void;
      onMouseEnter?: (e: MouseEvent & { currentTarget: T }) => void;
      onMouseLeave?: (e: MouseEvent & { currentTarget: T }) => void;
      onMouseOver?: (e: MouseEvent & { currentTarget: T }) => void;
      onMouseOut?: (e: MouseEvent & { currentTarget: T }) => void;
      onContextMenu?: (e: MouseEvent & { currentTarget: T }) => void;

      // Keyboard
      onKeyDown?: (e: KeyboardEvent & { currentTarget: T }) => void;
      onKeyUp?: (e: KeyboardEvent & { currentTarget: T }) => void;
      onKeyPress?: (e: KeyboardEvent & { currentTarget: T }) => void;

      // Focus
      onFocus?: (e: FocusEvent & { currentTarget: T }) => void;
      onBlur?: (e: FocusEvent & { currentTarget: T }) => void;

      // Form / input
      onInput?: (e: InputEvent & { currentTarget: T }) => void;
      onBeforeInput?: (e: InputEvent & { currentTarget: T }) => void;
      onChange?: (e: Event & { currentTarget: T }) => void;
      onSubmit?: (e: SubmitEvent & { currentTarget: T }) => void;
      onReset?: (e: Event & { currentTarget: T }) => void;
      onInvalid?: (e: Event & { currentTarget: T }) => void;
      onSelect?: (e: Event & { currentTarget: T }) => void;

      // Clipboard
      onCopy?: (e: ClipboardEvent & { currentTarget: T }) => void;
      onCut?: (e: ClipboardEvent & { currentTarget: T }) => void;
      onPaste?: (e: ClipboardEvent & { currentTarget: T }) => void;

      // Composition (IME)
      onCompositionStart?: (e: CompositionEvent & { currentTarget: T }) => void;
      onCompositionUpdate?: (e: CompositionEvent & { currentTarget: T }) => void;
      onCompositionEnd?: (e: CompositionEvent & { currentTarget: T }) => void;

      // Drag & drop
      onDrag?: (e: DragEvent & { currentTarget: T }) => void;
      onDragStart?: (e: DragEvent & { currentTarget: T }) => void;
      onDragEnd?: (e: DragEvent & { currentTarget: T }) => void;
      onDragEnter?: (e: DragEvent & { currentTarget: T }) => void;
      onDragOver?: (e: DragEvent & { currentTarget: T }) => void;
      onDragLeave?: (e: DragEvent & { currentTarget: T }) => void;
      onDrop?: (e: DragEvent & { currentTarget: T }) => void;

      // Pointer
      onPointerDown?: (e: PointerEvent & { currentTarget: T }) => void;
      onPointerMove?: (e: PointerEvent & { currentTarget: T }) => void;
      onPointerUp?: (e: PointerEvent & { currentTarget: T }) => void;
      onPointerCancel?: (e: PointerEvent & { currentTarget: T }) => void;
      onPointerEnter?: (e: PointerEvent & { currentTarget: T }) => void;
      onPointerLeave?: (e: PointerEvent & { currentTarget: T }) => void;
      onPointerOver?: (e: PointerEvent & { currentTarget: T }) => void;
      onPointerOut?: (e: PointerEvent & { currentTarget: T }) => void;
      onGotPointerCapture?: (e: PointerEvent & { currentTarget: T }) => void;
      onLostPointerCapture?: (e: PointerEvent & { currentTarget: T }) => void;

      // Touch
      onTouchStart?: (e: TouchEvent & { currentTarget: T }) => void;
      onTouchMove?: (e: TouchEvent & { currentTarget: T }) => void;
      onTouchEnd?: (e: TouchEvent & { currentTarget: T }) => void;
      onTouchCancel?: (e: TouchEvent & { currentTarget: T }) => void;

      // Scroll/Wheel
      onScroll?: (e: Event & { currentTarget: T }) => void;
      onWheel?: (e: WheelEvent & { currentTarget: T }) => void;

      // Media
      onLoad?: (e: Event & { currentTarget: T }) => void;
      onError?: (e: Event & { currentTarget: T }) => void;
      onAbort?: (e: Event & { currentTarget: T }) => void;
      onCanPlay?: (e: Event & { currentTarget: T }) => void;
      onCanPlayThrough?: (e: Event & { currentTarget: T }) => void;
      onDurationChange?: (e: Event & { currentTarget: T }) => void;
      onEmptied?: (e: Event & { currentTarget: T }) => void;
      onEncrypted?: (e: Event & { currentTarget: T }) => void;
      onEnded?: (e: Event & { currentTarget: T }) => void;
      onLoadedData?: (e: Event & { currentTarget: T }) => void;
      onLoadedMetadata?: (e: Event & { currentTarget: T }) => void;
      onPause?: (e: Event & { currentTarget: T }) => void;
      onPlay?: (e: Event & { currentTarget: T }) => void;
      onPlaying?: (e: Event & { currentTarget: T }) => void;
      onProgress?: (e: ProgressEvent & { currentTarget: T }) => void;
      onRateChange?: (e: Event & { currentTarget: T }) => void;
      onSeeked?: (e: Event & { currentTarget: T }) => void;
      onSeeking?: (e: Event & { currentTarget: T }) => void;
      onStalled?: (e: Event & { currentTarget: T }) => void;
      onSuspend?: (e: Event & { currentTarget: T }) => void;
      onTimeUpdate?: (e: Event & { currentTarget: T }) => void;
      onVolumeChange?: (e: Event & { currentTarget: T }) => void;
      onWaiting?: (e: Event & { currentTarget: T }) => void;

      // Animations / transitions
      onAnimationStart?: (e: AnimationEvent & { currentTarget: T }) => void;
      onAnimationEnd?: (e: AnimationEvent & { currentTarget: T }) => void;
      onAnimationIteration?: (e: AnimationEvent & { currentTarget: T }) => void;
      onTransitionStart?: (e: TransitionEvent & { currentTarget: T }) => void;
      onTransitionEnd?: (e: TransitionEvent & { currentTarget: T }) => void;
      onTransitionRun?: (e: TransitionEvent & { currentTarget: T }) => void;
      onTransitionCancel?: (e: TransitionEvent & { currentTarget: T }) => void;
    }

    /* --------------------------- Global HTML attrs -------------------------- */

    interface HTMLAttributes<T extends HTMLElement = HTMLElement> extends DOMEvents<T> {
      // Common
      id?: string;
      // class?: string;
      className?: string;
      title?: string;
      style?: Partial<CSSStyleDeclaration> | Record<string, string | number> | string;
      key?: string | number;

      // Global attributes
      accessKey?: string;
      contentEditable?: boolean | "true" | "false";
      dir?: "ltr" | "rtl" | "auto";
      draggable?: boolean | "true" | "false";
      hidden?: boolean;
      inert?: boolean;
      lang?: string;
      spellCheck?: boolean | "true" | "false";
      tabIndex?: number;
      translate?: "yes" | "no";
      inputMode?: string;
      is?: string;
      role?: string;
      slot?: string;
      part?: string;

      // Data & ARIA
      [dataAttr: `data-${string}`]: string | number | boolean | undefined;
      [ariaAttr: `aria-${string}`]: string | number | boolean | undefined;

      // Children
      children?: JSX.Element | string | number | boolean | null | undefined | (JSX.Element | string | number | boolean | null | undefined)[];
    }

    /* ----------------------- Element-specific HTML attrs -------------------- */

    interface AnchorHTMLAttributes<T extends HTMLAnchorElement = HTMLAnchorElement>
      extends HTMLAttributes<T> {
      href?: string;
      target?: "_self" | "_blank" | "_parent" | "_top" | string;
      rel?: string;
      hrefLang?: string;
      type?: string;
      referrerPolicy?: ReferrerPolicy;
    }

    interface ImgHTMLAttributes<T extends HTMLImageElement = HTMLImageElement>
      extends HTMLAttributes<T> {
      alt?: string;
      src?: string;
      srcSet?: string;
      sizes?: string;
      crossOrigin?: "anonymous" | "use-credentials" | "";
      decoding?: "sync" | "async" | "auto";
      loading?: "eager" | "lazy";
      referrerPolicy?: ReferrerPolicy;
      width?: number | string;
      height?: number | string;
    }

    interface FormHTMLAttributes<T extends HTMLFormElement = HTMLFormElement>
      extends HTMLAttributes<T> {
      acceptCharset?: string;
      action?: string;
      autoComplete?: string;
      encType?: string;
      method?: "get" | "post" | "dialog" | string;
      name?: string;
      noValidate?: boolean;
      target?: string;
    }

    interface LabelHTMLAttributes<T extends HTMLLabelElement = HTMLLabelElement>
      extends HTMLAttributes<T> {
      htmlFor?: string;
      form?: string;
    }

    interface IframeHTMLAttributes<T extends HTMLIFrameElement = HTMLIFrameElement>
      extends HTMLAttributes<T> {
      src?: string;
      srcDoc?: string;
      name?: string;
      allow?: string;
      allowFullScreen?: boolean;
      loading?: "eager" | "lazy";
      referrerPolicy?: ReferrerPolicy;
      sandbox?: string;
      width?: number | string;
      height?: number | string;
    }

    interface ScriptHTMLAttributes<T extends HTMLScriptElement = HTMLScriptElement>
      extends HTMLAttributes<T> {
      async?: boolean;
      defer?: boolean;
      src?: string;
      type?: string;
      noModule?: boolean;
      crossOrigin?: "anonymous" | "use-credentials" | "";
      integrity?: string;
      referrerPolicy?: ReferrerPolicy;
    }

    interface LinkHTMLAttributes<T extends HTMLLinkElement = HTMLLinkElement>
      extends HTMLAttributes<T> {
      href?: string;
      rel?: string;
      as?: string;
      crossOrigin?: "anonymous" | "use-credentials" | "";
      type?: string;
      media?: string;
      sizes?: string;
      hrefLang?: string;
      referrerPolicy?: ReferrerPolicy;
      imageSrcSet?: string;
      imageSizes?: string;
    }

    interface MetaHTMLAttributes<T extends HTMLMetaElement = HTMLMetaElement>
      extends HTMLAttributes<T> {
      name?: string;
      httpEquiv?: string;
      charSet?: string;
      content?: string;
    }

    interface AudioHTMLAttributes<T extends HTMLAudioElement = HTMLAudioElement>
      extends HTMLAttributes<T> {
      src?: string;
      autoPlay?: boolean;
      controls?: boolean;
      loop?: boolean;
      muted?: boolean;
      preload?: "none" | "metadata" | "auto" | string;
    }

    interface VideoHTMLAttributes<T extends HTMLVideoElement = HTMLVideoElement>
      extends AudioHTMLAttributes<T> {
      poster?: string;
      playsInline?: boolean;
      width?: number | string;
      height?: number | string;
    }

    interface SourceHTMLAttributes<T extends HTMLSourceElement = HTMLSourceElement>
      extends HTMLAttributes<T> {
      src?: string;
      srcSet?: string;
      type?: string;
      sizes?: string;
      media?: string;
    }

    interface TrackHTMLAttributes<T extends HTMLTrackElement = HTMLTrackElement>
      extends HTMLAttributes<T> {
      default?: boolean;
      kind?: "subtitles" | "captions" | "descriptions" | "chapters" | "metadata" | string;
      label?: string;
      src?: string;
      srcLang?: string;
    }

    interface OptionHTMLAttributes<T extends HTMLOptionElement = HTMLOptionElement>
      extends HTMLAttributes<T> {
      disabled?: boolean;
      label?: string;
      selected?: boolean;
      value?: string | number | readonly string[];
    }

    interface ProgressHTMLAttributes<T extends HTMLProgressElement = HTMLProgressElement>
      extends HTMLAttributes<T> {
      max?: number | string;
      value?: number | string;
    }

    interface MeterHTMLAttributes<T extends HTMLMeterElement = HTMLMeterElement>
      extends HTMLAttributes<T> {
      value?: number | string;
      min?: number | string;
      max?: number | string;
      low?: number | string;
      high?: number | string;
      optimum?: number | string;
    }

    interface DetailsHTMLAttributes<T extends HTMLDetailsElement = HTMLDetailsElement>
      extends HTMLAttributes<T> {
      open?: boolean;
    }

    interface DialogHTMLAttributes<T extends HTMLDialogElement = HTMLDialogElement>
      extends HTMLAttributes<T> {
      open?: boolean;
      returnValue?: string;
    }

    interface CanvasHTMLAttributes<T extends HTMLCanvasElement = HTMLCanvasElement>
      extends HTMLAttributes<T> {
      width?: number | string;
      height?: number | string;
    }

    /* -------------------- Basic form controls (already present) ------------- */

    interface InputHTMLAttributes<T extends HTMLInputElement = HTMLInputElement>
      extends HTMLAttributes<T> {
      type?: string;
      value?: string | number | readonly string[];
      defaultValue?: string | number | readonly string[];
      checked?: boolean;
      defaultChecked?: boolean;
      placeholder?: string;
      disabled?: boolean;
      readOnly?: boolean;
      multiple?: boolean;
      min?: number | string;
      max?: number | string;
      step?: number | string;
      pattern?: string;
      name?: string;
      list?: string;
      size?: number;
      minLength?: number;
      maxLength?: number;
      autoComplete?: string;
      autoFocus?: boolean;
      form?: string;
      required?: boolean;
      accept?: string;
      capture?: boolean | string;
      inputMode?: string;
      autocomplete?: string;
      
    }

    interface TextareaHTMLAttributes<T extends HTMLTextAreaElement = HTMLTextAreaElement>
      extends HTMLAttributes<T> {
      value?: string;
      defaultValue?: string;
      rows?: number;
      cols?: number;
      placeholder?: string;
      disabled?: boolean;
      readOnly?: boolean;
      name?: string;
      wrap?: string;
      autoFocus?: boolean;
      form?: string;
      required?: boolean;
      maxLength?: number;
      minLength?: number;
    }

    interface SelectHTMLAttributes<T extends HTMLSelectElement = HTMLSelectElement>
      extends HTMLAttributes<T> {
      value?: string | number | readonly string[];
      multiple?: boolean;
      disabled?: boolean;
      name?: string;
      autoFocus?: boolean;
      form?: string;
      required?: boolean;
      size?: number;
    }

    interface ButtonHTMLAttributes<T extends HTMLButtonElement = HTMLButtonElement>
      extends HTMLAttributes<T> {
      disabled?: boolean;
      type?: "button" | "submit" | "reset";
      value?: string | number;
      name?: string;
      autoFocus?: boolean;
      form?: string;
      formAction?: string;
      formEncType?: string;
      formMethod?: string;
      formNoValidate?: boolean;
      formTarget?: string;
    }

    /* ------------------------------ SVG attrs ------------------------------- */

    interface SVGAttributes<T extends SVGElement = SVGElement>
      extends Partial<Record<string, string | number | boolean | undefined>>, DOMEvents<T> {
      class?: string;
      className?: string;
      style?: Partial<CSSStyleDeclaration> | Record<string, string | number> | string;
      key?: string | number;

      // common SVG presentation attrs (add more as needed)
      fill?: string;
      stroke?: string;
      strokeWidth?: number | string;
      viewBox?: string;
      width?: number | string;
      height?: number | string;
      x?: number | string;
      y?: number | string;

      [dataAttr: `data-${string}`]: string | number | boolean | undefined;
      [ariaAttr: `aria-${string}`]: string | number | boolean | undefined;
    }

    /* ------------------------ Intrinsic element mapping --------------------- */

    type IntrinsicHTMLElements = {
      [K in keyof HTMLElementTagNameMap]: HTMLAttributes<HTMLElementTagNameMap[K]>;
    } & {
      a: AnchorHTMLAttributes<HTMLAnchorElement>;
      img: ImgHTMLAttributes<HTMLImageElement>;
      form: FormHTMLAttributes<HTMLFormElement>;
      label: LabelHTMLAttributes<HTMLLabelElement>;
      iframe: IframeHTMLAttributes<HTMLIFrameElement>;
      script: ScriptHTMLAttributes<HTMLScriptElement>;
      link: LinkHTMLAttributes<HTMLLinkElement>;
      meta: MetaHTMLAttributes<HTMLMetaElement>;
      audio: AudioHTMLAttributes<HTMLAudioElement>;
      video: VideoHTMLAttributes<HTMLVideoElement>;
      source: SourceHTMLAttributes<HTMLSourceElement>;
      track: TrackHTMLAttributes<HTMLTrackElement>;
      option: OptionHTMLAttributes<HTMLOptionElement>;
      progress: ProgressHTMLAttributes<HTMLProgressElement>;
      meter: MeterHTMLAttributes<HTMLMeterElement>;
      details: DetailsHTMLAttributes<HTMLDetailsElement>;
      dialog: DialogHTMLAttributes<HTMLDialogElement>;
      canvas: CanvasHTMLAttributes<HTMLCanvasElement>;
      input: InputHTMLAttributes<HTMLInputElement>;
      textarea: TextareaHTMLAttributes<HTMLTextAreaElement>;
      select: SelectHTMLAttributes<HTMLSelectElement>;
      button: ButtonHTMLAttributes<HTMLButtonElement>;
    };

    type IntrinsicSVGElements = {
      [K in keyof SVGElementTagNameMap]: SVGAttributes<SVGElementTagNameMap[K]>;
    };

    interface IntrinsicElements extends IntrinsicHTMLElements, IntrinsicSVGElements { }
  }
}

export { };
