import { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Building,
  Globe,
  Edit3,
  Clock,
  Calendar,
  BadgeCheck,
  ChevronRight,
  HeartHandshake,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/components/ui/primitives/Button';
import { useAuth } from '../../../hooks/useAuth';
import { useSensitiveProfileFields } from '../hooks/useSensitiveProfileFields';
import { BankInformationSection } from './BankInformationSection';
import { EducationSection } from './EducationSection';
import { EmploymentSection } from './EmploymentSection';
import { CertificationsSection } from './CertificationsSection';
import { IdentityVerificationSection } from './IdentityVerificationSection';
import type { ProfileInfoTabProps } from '../types';

export const ProfileInfoTab = ({
  user,
  empProfile,
  isEditing,
  onStartEdit,
  onElevationClick,
}: ProfileInfoTabProps) => {
  const { isSuperadmin } = useAuth();
  const [showMoreContact, setShowMoreContact] = useState(false);
  const {
    visibleFields,
    vaultUnmasked,
    isLoadingField,
    toggleSensitiveField,
    getSensitiveDisplay,
  } = useSensitiveProfileFields(user);

  const personal = empProfile?.personal;
  const bank = empProfile?.bank;
  const identity = empProfile?.identity;
  const education = empProfile?.education || [];
  const employment = empProfile?.employment || [];
  const certifications = empProfile?.certifications || [];

  const effectiveAddress =
    personal?.currentAddress || user.address || personal?.permanentAddress || 'Not specified';

  const effectivePermanentAddress =
    personal?.permanentAddress || personal?.currentAddress || user.address || 'Not specified';

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      {/* ── 1. Contact Information Matrix ── */}
      <div className="bg-surface-subtle/50 p-6 sm:p-8 rounded-3xl border border-border-subtle flex flex-col gap-6 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-foreground uppercase tracking-wider flex items-center gap-2">
            <Mail size={16} className="text-primary" /> Contact & Identification
          </h3>
          <div className="flex items-center gap-3">
            <Link
              to="/profile-completion"
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
              <span>Update via Form</span>
              <ChevronRight size={12} />
            </Link>
            {!isEditing && (
              <button
                onClick={onStartEdit}
                className="text-xs font-bold text-muted hover:text-foreground flex items-center gap-1 cursor-pointer transition-colors">
                <Edit3 size={12} /> Edit
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Employee Code */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
              Employee Code
            </span>
            <div className="text-xs font-bold text-foreground flex items-center gap-2 font-mono">
              <BadgeCheck size={14} className="text-primary" />
              {user.employeeCode || user.employeeId || 'Not specified'}
            </div>
          </div>

          {/* Email */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
              Email Address
            </span>
            <a
              href={`mailto:${user.email}`}
              className="text-xs font-bold text-foreground hover:text-primary transition-colors flex items-center gap-2 truncate">
              <Mail size={14} className="text-muted shrink-0" />
              <span className="truncate">{user.email || 'Not specified'}</span>
            </a>
          </div>

          {/* Contact No */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
              Primary Phone
            </span>
            <a
              href={`tel:${user.contactNo || personal?.contactNumber}`}
              className="text-xs font-bold text-foreground hover:text-primary transition-colors flex items-center gap-2">
              <Phone size={14} className="text-muted shrink-0" />
              <span>{user.contactNo || personal?.contactNumber || 'Not specified'}</span>
            </a>
          </div>

          {/* Alternate Contact */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
              Alternate Contact
            </span>
            <div className="text-xs font-bold text-foreground flex items-center gap-2">
              <Phone size={14} className="text-muted shrink-0" />
              <span>{personal?.alternateContact || 'Not specified'}</span>
            </div>
          </div>

          {/* Work Location */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
              Work Location / Base
            </span>
            <div className="text-xs font-bold text-foreground flex items-center gap-2">
              <MapPin size={14} className="text-muted shrink-0" />
              <span>{user.workLocation || user.department || 'Main Campus'}</span>
            </div>
          </div>

          {/* Current Address */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
              Residential / Current Address
            </span>
            <div className="text-xs font-bold text-foreground flex items-center gap-2">
              <MapPin size={14} className="text-muted shrink-0" />
              <span className="line-clamp-2">{effectiveAddress}</span>
            </div>
          </div>

          {/* Permanent Address */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
              Permanent Address
            </span>
            <div className="text-xs font-bold text-foreground flex items-center gap-2">
              <Building size={14} className="text-muted shrink-0" />
              <span className="line-clamp-2">{effectivePermanentAddress}</span>
            </div>
          </div>
        </div>

        {/* Emergency Contact Sub-section */}
        {(personal?.emergencyContactName || personal?.emergencyContactPhone) && (
          <div className="mt-2 pt-4 border-t border-border-subtle bg-surface-elevated/40 p-4 rounded-2xl">
            <div className="text-[11px] font-black text-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
              <HeartHandshake size={14} className="text-error" />
              Emergency Contact Matrix
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[10px] text-muted block font-semibold">Contact Person</span>
                <span className="font-bold text-foreground">{personal.emergencyContactName}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted block font-semibold">Relationship</span>
                <span className="font-bold text-foreground">
                  {personal.emergencyContactRelation || 'Relative'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-muted block font-semibold">Emergency Phone</span>
                <a
                  href={`tel:${personal.emergencyContactPhone}`}
                  className="font-bold text-primary hover:underline flex items-center gap-1.5">
                  <Phone size={12} />
                  {personal.emergencyContactPhone}
                </a>
              </div>
            </div>
          </div>
        )}

        {showMoreContact && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4 border-t border-border-subtle animate-in fade-in duration-200">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
                Country
              </span>
              <div className="text-xs font-bold text-foreground flex items-center gap-2">
                <Globe size={14} className="text-muted" />
                {user.country || personal?.nationality || 'India'}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
                Sub Organization / Unit
              </span>
              <div className="text-xs font-bold text-foreground">
                {user.subOrganization || user.department || 'Operations'}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider">
                Joined Date
              </span>
              <div className="text-xs font-bold text-foreground flex items-center gap-2">
                <Calendar size={14} className="text-muted" />
                {user.joinDate || 'Active'}
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => setShowMoreContact(!showMoreContact)}
          className="text-xs font-extrabold text-primary hover:text-primary/80 self-start cursor-pointer mt-1">
          {showMoreContact ? 'Show Less Details' : 'Show Additional Organizational Details'}
        </button>
      </div>

      <BankInformationSection
        bank={bank}
        isVisible={visibleFields.accountNumber}
        isLoading={isLoadingField.accountNumber}
        onToggleSensitiveField={() => toggleSensitiveField('accountNumber')}
        getSensitiveDisplay={getSensitiveDisplay}
        vaultAccountNumber={vaultUnmasked?.bank?.accountNumber}
      />

      <IdentityVerificationSection
        identity={identity}
        visibleFields={visibleFields}
        isLoadingField={isLoadingField}
        toggleSensitiveField={toggleSensitiveField}
        getSensitiveDisplay={getSensitiveDisplay}
        vaultIdentity={vaultUnmasked?.identity}
      />

      <EducationSection education={education} />
      <EmploymentSection employment={employment} />
      <CertificationsSection certifications={certifications} />

      {/* ── Work Hours & Status Banner ── */}
      <div className="bg-gradient-to-r from-primary-soft/30 via-surface-elevated to-surface-subtle p-6 rounded-3xl border border-primary/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <Clock size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-black text-foreground uppercase tracking-wider">
              Work Hours & Activity
            </span>
            <span className="text-sm font-bold text-primary">{user.workHours}</span>
            <span className="text-xs font-semibold text-muted">
              Status: {user.statusText} • Last seen {user.lastSeen}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/profile-completion"
            className="text-xs font-black text-primary hover:bg-primary/10 rounded-xl px-4 py-2 border border-primary/30 inline-flex items-center gap-1.5 transition-all">
            <Edit3 size={14} />
            Complete / Edit Details
          </Link>
          {!isSuperadmin && (
            <Button
              variant="ghost"
              onClick={onElevationClick}
              className="text-xs font-black text-muted hover:text-foreground hover:bg-surface-subtle rounded-xl px-3 py-2 border border-border-subtle">
              Request Admin Elevation
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
