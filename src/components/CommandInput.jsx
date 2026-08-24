const SUGGESTED_QUICK_COMMANDS = [
  'Add 2 bottles of water',
  'Add milk',
  'I need apples',
  'Find toothpaste under ₹100',
  'Make oranges 6',
  'Delete apples',
];

export default function CommandInput({ onExecuteCommand, isProcessing }) {
  const handleChipClick = (cmd) => {
    onExecuteCommand(cmd);
  };

  return (
    <section className="command-input-section" aria-label="Suggested Voice Commands">
      {/* Quick-action suggested chips */}
      <div className="quick-chips-wrapper">
        <span className="quick-chips-label">TRY SAYING</span>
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
