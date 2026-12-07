import { ChevronRight, X } from 'lucide-react';
import { statusBadgeStyles, statusLabels } from './adminConstants';

export const KpiCard = ({ label, value, subtext, icon: Icon, badge, tone = 'green' }) => {
  const tones = {
    green: { bg: 'bg-[#E8F5EE]', text: 'text-[#16845B]' },
    orange: { bg: 'bg-[#FFF4DF]', text: 'text-[#D97706]' },
    blue: { bg: 'bg-blue-50', text: 'text-blue-700' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-700' },
  };
  const currentTone = tones[tone] || tones.green;

  return (
    <div className="rounded-2xl border border-[#E8EEE9] bg-white p-5 shadow-xs hover:border-[#16845B]/40 hover:shadow-sm transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${currentTone.bg} ${currentTone.text}`}>
            <Icon size={20} />
          </div>
          <span className="rounded-md bg-[#F7F9F6] border border-[#E8EEE9] px-2 py-0.5 text-[10px] font-bold text-[#758278]">
            {badge}
          </span>
        </div>
        <p className="text-xs font-medium text-[#758278]">{label}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-[#17231D]">{value}</p>
      </div>
      <p className="mt-3 text-xs text-[#758278] border-t border-[#E8EEE9]/60 pt-2.5 truncate">{subtext}</p>
    </div>
  );
};

export const OperationalTile = ({ icon: Icon, label, value, unit, tone = 'amber', actionText, onClick }) => {
  const tones = {
    amber: { border: 'border-amber-200/80', bg: 'bg-amber-50/50', badgeBg: 'bg-amber-100', text: 'text-amber-800' },
    cyan: { border: 'border-cyan-200/80', bg: 'bg-cyan-50/50', badgeBg: 'bg-cyan-100', text: 'text-cyan-800' },
    rose: { border: 'border-rose-200/80', bg: 'bg-rose-50/50', badgeBg: 'bg-rose-100', text: 'text-rose-800' },
    emerald: { border: 'border-emerald-200/80', bg: 'bg-emerald-50/50', badgeBg: 'bg-emerald-100', text: 'text-emerald-800' },
  };
  const t = tones[tone] || tones.amber;

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border ${t.border} ${t.bg} p-4 transition-all hover:scale-[1.01] cursor-pointer flex items-center justify-between`}
    >
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.badgeBg} ${t.text}`}>
          <Icon size={19} />
        </div>
        <div>
          <p className="text-xs font-medium text-[#758278]">{label}</p>
          <p className="text-lg font-bold text-[#17231D]">
            {value} <span className="text-xs font-medium text-[#758278]">{unit}</span>
          </p>
        </div>
      </div>
      <div className="flex items-center text-xs font-bold text-[#16845B]">
        <span>{actionText}</span>
        <ChevronRight size={14} />
      </div>
    </div>
  );
};

export const StatusBadge = ({ status }) => {
  const style = statusBadgeStyles[status] || {
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border ${style.border} ${style.bg} px-2.5 py-1 text-xs font-bold ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {statusLabels[status] || status}
    </span>
  );
};

export const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-[#E8EEE9]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E8EEE9] bg-white px-6 py-4">
        <h3 className="text-base font-bold text-[#17231D]">{title}</h3>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-[#758278] hover:bg-slate-100 hover:text-[#17231D] transition-colors"
        >
          <X size={18} />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </div>
  </div>
);
