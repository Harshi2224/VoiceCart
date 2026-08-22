import { useState } from 'react';

const SUGGESTED_QUICK_COMMANDS = [
  'Add 2 bottles of water',
  'Add milk',
  'I need apples',
  'Find toothpaste under $5',
  'Show Colgate under 100',
  'Change milk quantity to 3',
  'Make oranges 6',
  'Delete apples',
];

export default function CommandInput({ onExecuteCommand, isProcessing }) {
  const [typedInput, setTypedInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    onExecuteCommand(typedInput.trim());
    setTypedInput('');
  };

  const handleChipClick = (cmd) => {
    onExecuteCommand(cmd);
  };

  return (
    <section className="command-input-section" aria-label="Typed Command Input">
      <form onSubmit={handleSubmit} className="command-input-form">
        <div className="input-group">
          <span className="input-prefix-icon" aria-hidden="true">💬</span>
          <input
            type="text"
            id="typed-command-input"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder="Type a voice command (e.g. 'Add 2 bottles of water' or 'Find soap under 3')..."
            className="command-text-input"
            disabled={isProcessing}
            aria-label="Type a shopping command"
          />
          <button
            type="submit"
            disabled={!typedInput.trim() || isProcessing}
            className="command-submit-button"
            aria-label="Execute typed command"
          >
            {isProcessing ? 'Running...' : 'Run'}
          </button>
        </div>
      </form>

      {/* Quick-action suggested chips */}
      <div className="quick-chips-wrapper">
        <span className="quick-chips-label">Quick test:</span>
        <div className="quick-chips-list">
          {SUGGESTED_QUICK_COMMANDS.map((cmd, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleChipClick(cmd)}
              className="quick-chip-button"
              disabled={isProcessing}
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
