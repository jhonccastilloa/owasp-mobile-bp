import { OWASP_CATEGORY } from '@/constants/owaspCategories';
import {
  PdfDataPer,
  PdfDataPermission,
  PermissionData,
  TransformPdfData,
} from '@/types/global';
import { evaluateStatus } from '../tool';
import { PermissionStatus } from '@/types/enums';

const percentageFormatter = new Intl.NumberFormat('en', {
  style: 'percent',
  maximumFractionDigits: 2,
});

const formatPercentage = (ratio: number): string => {
  const label = percentageFormatter.format(ratio);
  return ratio < 1 && label === '100%' ? '>99.99%' : label;
};

const transformDataForPdf = (data: PermissionData[]): TransformPdfData => {
  const groupedPermissions = data.reduce((obj: PdfDataPermission, item) => {
    if (!obj[item.owaspCategory]) {
      obj[item.owaspCategory] = {
        title: OWASP_CATEGORY[item.owaspCategory].title,
        percentageJustified: 0,
        percentageJustifiedLabel: '',
        permissions: [],
      };
    }
    obj[item.owaspCategory].permissions.push(item);
    return obj;
  }, {});

  let sumPercentage = 0;

  const groupedPermissionsWithPercentage = Object.entries(
    groupedPermissions
  ).map(([category, group]) => {
    const compliantCount = group.permissions.filter(
      ({ status }) => PermissionStatus.OK === status
    ).length;
    const percentageJustified = compliantCount / group.permissions.length;
    sumPercentage += percentageJustified;
    const scoredGroup: PdfDataPer = {
      ...group,
      percentageJustified,
      percentageJustifiedLabel: formatPercentage(percentageJustified),
    };
    return [category, scoredGroup] as const;
  });

  const categoryCount = groupedPermissionsWithPercentage.length;
  const totalPercentage = categoryCount > 0 ? sumPercentage / categoryCount : 0;
  groupedPermissionsWithPercentage.sort((a, b) => {
    const numA = parseInt(a[0].replace('M', ''), 10);
    const numB = parseInt(b[0].replace('M', ''), 10);
    return numA - numB;
  });

  return {
    status: evaluateStatus(totalPercentage * 100).category,
    percentage: totalPercentage,
    percentageLabel:
      categoryCount > 0 ? formatPercentage(totalPercentage) : 'N/A',
    owasp: Object.fromEntries(groupedPermissionsWithPercentage),
  };
};

export default transformDataForPdf;
