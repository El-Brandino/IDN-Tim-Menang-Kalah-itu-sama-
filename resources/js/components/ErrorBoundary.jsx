import React, { Component } from 'react';
import ErrorState from './ui/ErrorState.jsx';

/**
 * Catches render/lifecycle errors in its subtree and shows a recovery UI.
 * Pass `fallback` as a node or a function receiving `{ error, reset }`.
 */
export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
        this.reset = this.reset.bind(this);
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, errorInfo) {
        if (typeof this.props.onError === 'function') {
            this.props.onError(error, errorInfo);
            return;
        }

        console.error('Unhandled UI error:', error, errorInfo);
    }

    componentDidUpdate(previousProps) {
        if (
            this.state.error !== null &&
            previousProps.resetKey !== this.props.resetKey
        ) {
            this.setState({ error: null });
        }
    }

    reset() {
        this.setState({ error: null });

        if (typeof this.props.onReset === 'function') {
            this.props.onReset();
        }
    }

    render() {
        const { children, fallback } = this.props;

        if (this.state.error) {
            if (typeof fallback === 'function') {
                return fallback({ error: this.state.error, reset: this.reset });
            }

            if (fallback) {
                return fallback;
            }

            return (
                <div className="page-container">
                    <ErrorState
                        message="An unexpected error interrupted this page. Try again, or reload if the problem continues."
                        onRetry={this.reset}
                        title="Something went wrong"
                    />
                </div>
            );
        }

        return children;
    }
}
