module.exports = {
  content: ['./src/**/*.jsx'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)', surface: 'var(--surface)', surface2: 'var(--surface2)', ink: 'var(--ink)', mute: 'var(--mute)',
        line: 'var(--line)', accent: 'var(--accent)', 'accent-ink': 'var(--accent-ink)', brand: 'var(--brand)',
        'brand-ink': 'var(--brand-ink)', good: 'var(--good)', 'good-soft': 'var(--good-soft)', bad: 'var(--bad)',
        'bad-soft': 'var(--bad-soft)', warn: 'var(--warn)', 'warn-soft': 'var(--warn-soft)'
      },
      fontFamily: { body: 'var(--font-body)', display: 'var(--font-display)' }
    }
  }
};
