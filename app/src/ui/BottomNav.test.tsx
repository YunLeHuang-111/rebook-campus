import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { BottomNav } from './BottomNav';

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); });

it('tapping the current tab again scrolls to the top instead of navigating', () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const navigate = vi.fn();
  window.history.replaceState(null, '', '/');
  render(<main className="app-main"><h1>Home</h1><BottomNav active="home" navigate={navigate} /></main>);
  fireEvent.click(screen.getByRole('link', { name: 'Home' }));
  expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  expect(navigate).not.toHaveBeenCalled();
  expect(document.activeElement?.tagName).toBe('H1');
  fireEvent.click(screen.getByRole('link', { name: 'Search' }));
  expect(navigate).toHaveBeenCalledWith('/search');
  scroll.mockRestore();
});

it('from a page inside the tab (e.g. a book), the tab goes back to its main page', () => {
  const navigate = vi.fn();
  window.history.replaceState(null, '', '/books/x');
  render(<BottomNav active="home" navigate={navigate} />);
  fireEvent.click(screen.getByRole('link', { name: 'Home' }));
  expect(navigate).toHaveBeenCalledWith('/');
});
