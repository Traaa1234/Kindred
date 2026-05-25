export function BreathingLoader() {
  return (
    <div className="flex items-center justify-center py-16" aria-label="Composing">
      <div className="breathing-rect" />
      <style jsx>{`
        .breathing-rect {
          width: 56px;
          height: 56px;
          background-color: #7C5A3C;
          opacity: 0.15;
          border-radius: 4px;
          animation: breathe 6s ease-in-out infinite;
        }
        @keyframes breathe {
          0%, 100% { transform: scale(1);   opacity: 0.12; }
          50%       { transform: scale(1.5); opacity: 0.28; }
        }
      `}</style>
    </div>
  );
}
