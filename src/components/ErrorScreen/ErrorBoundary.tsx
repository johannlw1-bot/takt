import { Component, type ReactNode } from 'react'
import { ErrorScreen } from './ErrorScreen'

/**
 * Last line of defence: if rendering the app throws, show a calm page (the data is safe, here is
 * an export) instead of a blank screen.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('Transitly crashed', error)
  }

  render() {
    return this.state.error ? <ErrorScreen error={this.state.error} /> : this.props.children
  }
}
