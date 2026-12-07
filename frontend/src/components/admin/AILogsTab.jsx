import { Bot, Eye, RefreshCw, Search, Trash2 } from 'lucide-react';
import { formatCurrency, formatDate } from './adminConstants';
import { Modal } from './AdminSharedUI';

export const AILogDetailModal = ({
  selectedAILog,
  onClose,
  onDeleteLog,
}) => {
  if (!selectedAILog) return null;

  return (
    <Modal title="Chi tiết câu hỏi & phản hồi AI" onClose={onClose}>
      <div className="space-y-5 text-xs">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F7F9F6] border border-[#E8EEE9]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[#E8F5EE] text-[#16845B] font-bold flex items-center justify-center text-sm shrink-0 overflow-hidden">
              {selectedAILog.user?.avatar ? (
                <img src={selectedAILog.user.avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                (selectedAILog.userName || selectedAILog.user?.name || 'K')[0].toUpperCase()
              )}
            </div>
            <div>
              <p className="font-bold text-[#17231D] text-sm">{selectedAILog.userName || selectedAILog.user?.name || 'Khách hàng'}</p>
              <p className="text-[#758278] text-[11px]">{selectedAILog.userEmail || selectedAILog.user?.email || 'Chưa có email'}</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-[#758278] block">Thời gian hỏi:</span>
            <span className="font-semibold text-[#17231D]">{formatDate(selectedAILog.createdAt)}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[#E8EEE9] bg-white">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#758278] block mb-1.5">
            Câu hỏi của người dùng:
          </span>
          <p className="text-sm font-semibold text-[#17231D] leading-relaxed">
            {selectedAILog.question}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {selectedAILog.topics?.map((topic, idx) => (
              <span key={idx} className="rounded-md bg-[#E8F5EE] px-2 py-0.5 text-[10px] font-bold text-[#16845B]">
                {topic}
              </span>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[#16845B]/20 bg-[#E8F5EE]/30">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#16845B] block mb-1.5 flex items-center gap-1.5">
            <Bot size={14} /> Phản hồi từ trợ lý FoodCare AI:
          </span>
          <div className="text-[#17231D] text-xs leading-relaxed whitespace-pre-line space-y-1">
            {selectedAILog.aiResponse?.replace(/RECOMMENDATIONS:.*/i, '').trim()}
          </div>
        </div>

        {selectedAILog.recommendedFoods?.length > 0 && (
          <div className="p-4 rounded-xl border border-[#E8EEE9] bg-white">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#758278] block mb-2.5">
              Món ăn được gợi ý kèm theo ({selectedAILog.recommendedFoods.length})
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              {selectedAILog.recommendedFoods.map((food) => (
                <div key={food._id} className="flex items-center gap-2.5 p-2 rounded-lg bg-[#F7F9F6] border border-[#E8EEE9]">
                  {food.images?.[0] && (
                    <img src={food.images[0]} alt="" className="h-10 w-10 rounded-md object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#17231D] truncate">{food.name}</p>
                    <p className="text-[#16845B] font-semibold">{formatCurrency(food.price)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8EEE9]">
          <button
            type="button"
            onClick={() => onDeleteLog(selectedAILog._id)}
            className="h-8 px-3 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors"
          >
            Xóa câu hỏi này
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-lg bg-[#16845B] text-white font-semibold hover:bg-[#116344] transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  );
};

const AILogsTab = ({
  aiLogs,
  aiLogsLoading,
  aiTopicFilter,
  setAiTopicFilter,
  aiSearchTerm,
  setAiSearchTerm,
  fetchAILogs,
  handleClearAllAILogs,
  handleDeleteAILog,
  deletingAILogId,
  setSelectedAILog,
}) => (
  <div className="space-y-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#17231D] flex items-center gap-2">
          <Bot className="text-[#16845B]" size={26} /> Quản lý nhật ký AI
        </h1>
        <p className="text-xs text-[#758278]">
          Tra cứu và kiểm soát toàn bộ câu hỏi tư vấn sức khỏe, dinh dưỡng của người dùng trên toàn hệ thống
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={fetchAILogs}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E8EEE9] bg-white px-3.5 text-xs font-semibold text-[#17231D] hover:bg-[#F7F9F6] transition-colors shadow-2xs"
        >
          <RefreshCw size={14} className={aiLogsLoading ? 'animate-spin' : ''} /> Làm mới
        </button>
        {aiLogs.length > 0 && (
          <button
            onClick={handleClearAllAILogs}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/60 px-3.5 text-xs font-semibold text-red-600 hover:bg-red-100 transition-colors shadow-2xs"
          >
            <Trash2 size={14} /> Xóa tất cả
          </button>
        )}
      </div>
    </div>

    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8EEE9] bg-white p-4 shadow-xs">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#758278]" size={16} />
        <input
          type="text"
          placeholder="Tìm theo nội dung câu hỏi, tên khách hàng, email..."
          value={aiSearchTerm}
          onChange={(e) => setAiSearchTerm(e.target.value)}
          className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] pl-10 pr-4 text-xs font-medium text-[#17231D] outline-none transition focus:border-[#16845B] focus:bg-white"
        />
      </div>
      <div className="flex items-center gap-3">
        <select
          value={aiTopicFilter}
          onChange={(e) => setAiTopicFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs font-semibold text-[#17231D] outline-none focus:border-[#16845B]"
        >
          <option value="all">Tất cả chủ đề</option>
          <option value="Tiểu đường">Tiểu đường</option>
          <option value="Giảm cân / Eat Clean">Giảm cân / Eat Clean</option>
          <option value="Tăng cơ / Gym">Tăng cơ / Gym</option>
          <option value="Ăn chay">Ăn chay</option>
          <option value="Tim mạch / Huyết áp">Tim mạch / Huyết áp</option>
          <option value="Dạ dày / Tiêu hóa">Dạ dày / Tiêu hóa</option>
          <option value="Chào hỏi / Xã giao">Chào hỏi / Xã giao</option>
          <option value="Tư vấn món ăn">Tư vấn món ăn</option>
        </select>
        <span className="text-xs text-[#758278]">
          Tổng cộng <span className="font-bold text-[#17231D]">{aiLogs.length}</span> câu hỏi
        </span>
      </div>
    </div>

    <div className="rounded-2xl border border-[#E8EEE9] bg-white shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F9F6] text-[#758278] border-b border-[#E8EEE9]">
            <tr>
              <th className="py-3 px-4 font-bold">Khách hàng</th>
              <th className="py-3 px-4 font-bold">Nội dung câu hỏi &amp; Chủ đề</th>
              <th className="py-3 px-4 font-bold">Phản hồi của AI</th>
              <th className="py-3 px-4 font-bold whitespace-nowrap">Thời gian</th>
              <th className="py-3 px-4 font-bold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EEE9]">
            {aiLogsLoading ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-xs text-[#758278]">
                  <div className="flex items-center justify-center gap-2">
                    <RefreshCw size={16} className="animate-spin text-[#16845B]" />
                    Đang tải dữ liệu nhật ký AI...
                  </div>
                </td>
              </tr>
            ) : aiLogs.length > 0 ? (
              aiLogs.map((log) => (
                <tr key={log._id} className="hover:bg-[#F7F9F6]/60 transition-colors">
                  <td className="py-3.5 px-4 align-top">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-[#E8F5EE] text-[#16845B] font-bold flex items-center justify-center text-xs shrink-0 overflow-hidden">
                        {log.user?.avatar ? (
                          <img src={log.user.avatar} alt="" className="h-full w-full object-cover" />
                        ) : (
                          (log.userName || log.user?.name || 'K')[0].toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-[#17231D] truncate max-w-[120px]">
                          {log.userName || log.user?.name || 'Khách hàng'}
                        </p>
                        <p className="text-[10px] text-[#758278] truncate max-w-[120px]">
                          {log.userEmail || log.user?.email || '—'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 align-top max-w-xs">
                    <p className="font-semibold text-[#17231D] line-clamp-2 leading-relaxed">
                      {log.question}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {log.topics?.map((topic, tIdx) => (
                        <span
                          key={tIdx}
                          className="rounded-md bg-[#E8F5EE] px-1.5 py-0.5 text-[10px] font-bold text-[#16845B]"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 align-top max-w-sm">
                    <p className="text-[#758278] line-clamp-2 leading-relaxed">
                      {log.aiResponse?.replace(/RECOMMENDATIONS:.*/i, '').trim()}
                    </p>
                    {log.recommendedFoods?.length > 0 && (
                      <p className="mt-1 text-[11px] font-bold text-[#16845B]">
                        🍴 {log.recommendedFoods.length} món ăn được đề xuất
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-4 align-top whitespace-nowrap text-[11px] text-[#758278]">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedAILog(log)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E8EEE9] px-2 text-[11px] font-semibold text-[#17231D] hover:bg-[#E8F5EE] hover:text-[#16845B] transition-colors"
                      >
                        <Eye size={12} /> Xem
                      </button>
                      <button
                        onClick={() => handleDeleteAILog(log._id)}
                        disabled={deletingAILogId === log._id}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-red-200 px-2 text-[11px] font-semibold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        <Trash2 size={12} /> Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="p-12 text-center text-xs text-[#758278]">
                  <Bot className="mx-auto mb-2 text-[#758278]/40" size={32} />
                  Không có nhật ký câu hỏi AI nào phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

export default AILogsTab;
