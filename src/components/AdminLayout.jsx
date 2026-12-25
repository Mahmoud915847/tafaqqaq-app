import React from 'react';
import PortalLayout from './PortalLayout';

const SECTIONS = [
  {
    links: [{ label: 'طلبات الحسابات', path: '/admin/requests', icon: 'requests', also: '/admin/request/' }],
  },
  {
    heading: 'الإدارة',
    links: [
      { label: 'المكاتب', path: '/admin/offices', icon: 'office' },
      { label: 'التقييمات', path: '/admin/reviews', icon: 'star' },
      { label: 'طلبات الإعلانات', path: '/admin/ad-requests', icon: 'requests', also: '/admin/ad-request/' },
      { label: 'الإعلانات', path: '/admin/ads', icon: 'prices' },
      { label: 'عمولة المنصة', path: '/admin/commission', icon: 'prices' },
      { label: 'سجل التغييرات', path: '/admin/audit-log', icon: 'log' },
    ],
  },
];

const BOTTOM = [{ label: 'حسابي', path: '/admin/account', icon: 'user' }];

export default function AdminLayout() {
  return <PortalLayout label="حساب أدمن" sections={SECTIONS} bottom={BOTTOM} />;
}
