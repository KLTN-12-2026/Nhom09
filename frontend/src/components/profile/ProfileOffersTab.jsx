import { Link } from 'react-router-dom';
import { CheckCircle2, Crown, Diamond, Gift, User } from 'lucide-react';
import { formatCurrency } from './profileConstants';

const ProfileOffersTab = ({ tier, totalSpent = 0 }) => (
  <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-3d">
    <div className="mb-6 border-b pb-4">
      <h3 className="flex items-center gap-2 text-2xl font-bold text-dark">
        <Gift className="text-primary" />
        Ưu đãi của tôi
      </h3>
    </div>

    <div className="flex flex-col md:flex-row gap-6 mb-8">
      <div className={`flex-1 rounded-3xl p-6 relative overflow-hidden ${
        tier === 'Kim Cương' ? 'bg-gradient-to-br from-violet-50 to-violet-100 border border-violet-200' :
        tier === 'Vàng' ? 'bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200' :
        'bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200'
      }`}>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-500 mb-1">Hạng hiện tại</p>
            <h4 className={`text-3xl font-black ${
              tier === 'Kim Cương' ? 'text-violet-700' :
              tier === 'Vàng' ? 'text-amber-600' :
              'text-emerald-700'
            }`}>{tier || 'Thành viên'}</h4>
          </div>
          <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
            tier === 'Kim Cương' ? 'bg-violet-200 text-violet-600' :
            tier === 'Vàng' ? 'bg-amber-200 text-amber-600' :
            'bg-emerald-200 text-emerald-600'
          }`}>
            {tier === 'Kim Cương' ? <Diamond size={32} /> : tier === 'Vàng' ? <Crown size={32} /> : <User size={32} />}
          </div>
        </div>
      </div>

      <div className="flex-1 rounded-3xl p-6 bg-gray-50 border border-gray-100 flex flex-col justify-center">
        <p className="text-sm font-bold text-gray-500 mb-2">Tổng chi tiêu tích luỹ</p>
        <p className="text-3xl font-black text-dark mb-3">{formatCurrency(totalSpent)}</p>

        {tier === 'Kim Cương' ? (
          <div className="text-sm font-semibold text-violet-600">Bạn đã đạt hạng cao nhất!</div>
        ) : (
          <div>
            <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full ${tier === 'Vàng' ? 'bg-violet-500' : 'bg-amber-500'}`}
                style={{ width: `${Math.min(100, (totalSpent / (tier === 'Vàng' ? 20000000 : 5000000)) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Còn {formatCurrency((tier === 'Vàng' ? 20000000 : 5000000) - totalSpent)} nữa để lên hạng {tier === 'Vàng' ? 'Kim Cương' : 'Vàng'}
            </p>
          </div>
        )}
      </div>
    </div>

    <h4 className="text-xl font-bold text-dark mb-4">Quyền lợi của bạn</h4>
    <ul className="space-y-3">
      <li className="flex gap-3 text-sm text-gray-700">
        <CheckCircle2 className="mt-0.5 flex-none text-emerald-500" size={17} />
        <span>Theo dõi lịch sử đơn hàng, tích luỹ chi tiêu.</span>
      </li>
      {tier === 'Vàng' && (
        <li className="flex gap-3 text-sm text-gray-700 font-semibold">
          <CheckCircle2 className="mt-0.5 flex-none text-amber-500" size={17} />
          <span>Giảm 5% cho tất cả đơn hàng thanh toán.</span>
        </li>
      )}
      {tier === 'Kim Cương' && (
        <li className="flex gap-3 text-sm text-gray-700 font-semibold">
          <CheckCircle2 className="mt-0.5 flex-none text-violet-500" size={17} />
          <span>Giảm 10% cho tất cả đơn hàng thanh toán.</span>
        </li>
      )}
    </ul>

    <div className="mt-8 text-center">
      <Link to="/offers" className="inline-flex items-center gap-2 rounded-xl bg-gray-100 px-5 py-2 font-bold text-gray-700 transition hover:bg-gray-200">
        Xem chi tiết hạng mức
      </Link>
    </div>
  </section>
);

export default ProfileOffersTab;
