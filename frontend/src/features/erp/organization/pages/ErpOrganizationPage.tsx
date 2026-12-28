'use client';

import { useMemo, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import ErpEmptyState from '../../components/ErpEmptyState';
import { ErpBuildingIcon } from '../../components/ErpIcons';
import ErpPageHeader from '../../components/ErpPageHeader';
import BranchesSection from '../components/BranchesSection';
import CompanySection from '../components/CompanySection';
import DepartmentsSection from '../components/DepartmentsSection';
import DesignationsSection from '../components/DesignationsSection';

type OrgTabId = 'company' | 'branches' | 'departments' | 'designations';

interface OrgTab {
  id: OrgTabId;
  label: string;
  permission: string;
}

const ORG_TABS: readonly OrgTab[] = [
  { id: 'company', label: 'Company', permission: 'company:read' },
  { id: 'branches', label: 'Branches', permission: 'branches:read' },
  { id: 'departments', label: 'Departments', permission: 'departments:read' },
  { id: 'designations', label: 'Designations', permission: 'designations:read' },
];

export default function ErpOrganizationPage() {
  const { hasPermission, activeBranchId, branches } = useAuth();

  const visibleTabs = useMemo(
    () => ORG_TABS.filter((t) => hasPermission(t.permission)),
    [hasPermission]
  );

  const [selectedTab, setSelectedTab] = useState<OrgTabId>('company');
  const activeTab: OrgTabId | null = useMemo(() => {
    if (visibleTabs.length === 0) return null;
    if (visibleTabs.some((t) => t.id === selectedTab)) return selectedTab;
    return visibleTabs[0].id;
  }, [visibleTabs, selectedTab]);

  const activeBranchObj = branches.find((b) => b.id === activeBranchId);
  const branchBadge = activeBranchObj
    ? `${activeBranchObj.code} — ${activeBranchObj.name}`
    : activeBranchId === 'ALL'
      ? 'Company-Wide'
      : 'Organization';

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="Organization Management"
        description="Manage DRP IT Services company profile, branches, departments, and designations."
        badge={branchBadge}
      />

      {visibleTabs.length === 0 ? (
        <ErpEmptyState
          icon={<ErpBuildingIcon className="h-5 w-5" />}
          title="No Organization Permissions"
          description="Your current role does not grant read access to company, branches, departments, or designations."
        />
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Organization sections"
            className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2"
          >
            {visibleTabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedTab(tab.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'company' && <CompanySection />}
          {activeTab === 'branches' && <BranchesSection />}
          {activeTab === 'departments' && <DepartmentsSection />}
          {activeTab === 'designations' && <DesignationsSection />}
        </>
      )}
    </div>
  );
}
