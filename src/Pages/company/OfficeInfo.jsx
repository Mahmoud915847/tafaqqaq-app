import React from 'react';
import OfficePage from '../../components/OfficePage';
import OfficeProfileCard from '../../components/OfficeProfileCard';
import OfficeSealCard from '../../components/OfficeSealCard';

export default function OfficeInfo() {
  return (
    <OfficePage title="إدارة الملف">
      <OfficeProfileCard />
      <OfficeSealCard />
    </OfficePage>
  );
}
