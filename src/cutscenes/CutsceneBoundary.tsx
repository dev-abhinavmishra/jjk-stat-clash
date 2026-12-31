import React from 'react';

interface CutsceneBoundaryProps {
  children: React.ReactNode;
  /** Called after a lazy-load or render failure so the caller can resume gameplay. */
  onError: () => void;
}

interface CutsceneBoundaryState {
  failed: boolean;
}

/**
 * Keeps a failed cutscene (for example a chunk that cannot download) from
 * taking down the clash screen. The caller resumes its normal flow in onError.
 */
export class CutsceneBoundary extends React.Component<
  CutsceneBoundaryProps,
  CutsceneBoundaryState
> {
  state: CutsceneBoundaryState = { failed: false };

  static getDerivedStateFromError(): CutsceneBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    console.warn('Cutscene failed, continuing normal flow:', error);
    this.props.onError();
  }

  render(): React.ReactNode {
    if (this.state.failed) return null;
    return this.props.children;
  }
}
