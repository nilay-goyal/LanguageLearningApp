// Shared look for the tester pages. Plain on purpose: the real onboarding is designed in Phase 4.
export const PAGE_CSS = `
  body { margin: 0; background: #f3eee5; color: #191816; font: 16px/1.55 system-ui, -apple-system, 'Segoe UI', sans-serif; }
  main { max-width: 560px; margin: 0 auto; padding: 48px 24px 80px; }
  h1 { font: 600 28px/1.25 Georgia, 'Times New Roman', serif; margin: 0 0 12px; }
  h2 { font: 600 18px/1.3 system-ui, sans-serif; margin: 28px 0 8px; }
  p, li { margin: 0 0 10px; }
  ul { padding-left: 20px; margin: 0 0 12px; }
  small, .muted { color: #6f6a62; }
  .rule { height: 1px; background: #d9d2c5; margin: 24px 0; }
  label.check { display: flex; gap: 10px; align-items: flex-start; margin: 10px 0; cursor: pointer; }
  input[type=text] { font: inherit; width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #6f6a62; border-radius: 4px; background: #fff; }
  input[type=text]:focus { outline: 2px solid #24406b; outline-offset: 1px; }
  .choices { display: grid; gap: 8px; }
  .choice { text-align: left; font: inherit; padding: 12px 14px; border: 1px solid #d9d2c5; border-radius: 4px; background: #fff; cursor: pointer; }
  .choice.on { border-color: #24406b; box-shadow: inset 0 0 0 1px #24406b; }
  button.primary { font: inherit; font-weight: 600; padding: 11px 20px; border: 0; border-radius: 4px; background: #24406b; color: #fff; cursor: pointer; }
  button.primary:disabled { background: #a9b3c2; cursor: default; }
  button.quiet { font: inherit; padding: 11px 16px; border: 1px solid #6f6a62; border-radius: 4px; background: none; color: inherit; cursor: pointer; }
  .actions { display: flex; gap: 10px; align-items: center; margin-top: 20px; }
  .error { color: #a2462b; margin-top: 8px; }
  .progress { height: 2px; background: #d9d2c5; margin-bottom: 36px; }
  .progress > div { height: 100%; background: #24406b; }
  .word { font: 600 40px/1.2 Georgia, serif; margin: 28px 0 20px; }
`;
