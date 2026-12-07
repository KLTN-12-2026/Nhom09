import { memo, useMemo } from 'react';

const LABEL_PATTERN =
  /(Món chính|Món phụ|Đồ uống|Tráng miệng|Bữa sáng|Bữa trưa|Bữa tối|Gợi ý|Lưu ý|Khuyến nghị|Thực đơn|Calories|Protein|Tinh bột|Chất béo|Chất xơ|Giá|Lý do)\s*:/gi;

const FormattedAIResponse = memo(({ text = '' }) => {
  const renderedContent = useMemo(() => {
    return String(text || '').split('\n').map((rawLine, lineIndex) => {
      const line = rawLine.trim();
      if (!line) return <div key={lineIndex} className="h-2" />;

      const isBullet = line.startsWith('- ') || line.startsWith('* ');
      const cleanLine = isBullet ? line.substring(2) : line;
      const parts = cleanLine.split(/(\*\*.*?\*\*)/g);

      const content = parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-bold text-gray-900">
              {part.slice(2, -2)}
            </strong>
          );
        }

        return part.split(LABEL_PATTERN).map((subPart, sIdx) => {
          if (sIdx % 2 === 1) {
            return (
              <span key={`${pIdx}-${sIdx}`} className="font-extrabold text-primary-dark">
                {subPart}:
              </span>
            );
          }
          return subPart;
        });
      });

      return (
        <p
          key={lineIndex}
          className={`mb-1.5 last:mb-0 leading-relaxed ${
            isBullet
              ? 'pl-3.5 relative before:content-["•"] before:absolute before:left-0 before:text-primary before:font-bold'
              : ''
          }`}
        >
          {content}
        </p>
      );
    });
  }, [text]);

  return <div className="space-y-0.5 text-[14px] md:text-[15px]">{renderedContent}</div>;
});

FormattedAIResponse.displayName = 'FormattedAIResponse';

export default FormattedAIResponse;
