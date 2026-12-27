import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './kit.css';

/** Never leaves a blank page: if something breaks, say so and offer a way on. */
class Safety extends Component<{ children: ReactNode }, { failed: string | null }> {
  state = { failed: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { failed: e instanceof Error ? e.message : String(e) };
  }
  render() {
    if (this.state.failed === null) return this.props.children;
    return (
      <main className="panel stack" style={{ margin: '3rem auto', maxWidth: 560 }}>
        <h1>This page stopped working</h1>
        <p>Your place is saved. Load the page again to continue. In class, look at your neighbour's screen for now.</p>
        <p className="quiet small">Details: {this.state.failed}</p>
        <div><button className="primary" onClick={() => location.reload()}>Load again</button></div>
      </main>
    );
  }
}

export function mount(page: ReactNode) {
  createRoot(document.getElementById('app')!).render(<StrictMode><Safety>{page}</Safety></StrictMode>);
}
