import React from 'react';
import PortalLayout from './PortalLayout';

const SECTIONS = [
  {
    links: [
      { label: 'فحوصاتي', path: '/engineer/inspections', icon: 'orders' },
      { label: 'كتابة تقرير', path: '/engineer/write-report', icon: 'report' },
    ],
  },
];

const BOTTOM = [
  { label: 'حسابي', path: '/engineer/account', icon: 'user' },
];

export default function EngineerLayout() {
  return <PortalLayout label="حساب مهندس" sections={SECTIONS} bottom={BOTTOM} />;
}
