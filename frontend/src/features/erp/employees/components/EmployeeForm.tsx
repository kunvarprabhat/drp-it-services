'use client';

import { useMemo, useState } from 'react';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFormField from '../../components/ErpFormField';
import type {
  Branch,
  Department,
  Designation,
} from '../../organization/types/organization.types';
import type {
  CreateEmployeeInput,
  Employee,
  EmploymentType,
  Gender,
  UpdateEmployeeInput,
} from '../types/employee.types';
import {
  type ValidationErrors,
  validateEmployeeInput,
} from '../validation/employeeValidation';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export interface EmployeeFormProps {
  editingEmployee: Employee | null;
  branches: readonly Branch[];
  departments: readonly Department[];
  designations: readonly Designation[];
  managers: readonly Employee[];
  defaultBranchId: string | null;
  onCancel: () => void;
  onSubmitCreate: (payload: CreateEmployeeInput) => Promise<void>;
  onSubmitUpdate: (id: string, payload: UpdateEmployeeInput) => Promise<void>;
}

export default function EmployeeForm({
  editingEmployee,
  branches,
  departments,
  designations,
  managers,
  defaultBranchId,
  onCancel,
  onSubmitCreate,
  onSubmitUpdate,
}: EmployeeFormProps) {
  const isCreate = !editingEmployee;

  const [employeeCode, setEmployeeCode] = useState(
    editingEmployee?.employee_code ?? ''
  );
  const [firstName, setFirstName] = useState(editingEmployee?.first_name ?? '');
  const [middleName, setMiddleName] = useState(editingEmployee?.middle_name ?? '');
  const [lastName, setLastName] = useState(editingEmployee?.last_name ?? '');
  const [gender, setGender] = useState<string>(editingEmployee?.gender ?? '');
  const [dob, setDob] = useState(editingEmployee?.date_of_birth ?? '');

  const [workEmail, setWorkEmail] = useState(editingEmployee?.work_email ?? '');
  const [personalEmail, setPersonalEmail] = useState(
    editingEmployee?.personal_email ?? ''
  );
  const [phone, setPhone] = useState(editingEmployee?.phone ?? '');
  const [alternatePhone, setAlternatePhone] = useState(
    editingEmployee?.alternate_phone ?? ''
  );
  const [addressLine1, setAddressLine1] = useState(
    editingEmployee?.address_line1 ?? ''
  );
  const [city, setCity] = useState(editingEmployee?.city ?? '');
  const [stateVal, setStateVal] = useState(editingEmployee?.state ?? '');
  const [country, setCountry] = useState(editingEmployee?.country ?? '');
  const [postalCode, setPostalCode] = useState(editingEmployee?.postal_code ?? '');

  const [joiningDate, setJoiningDate] = useState(
    editingEmployee?.joining_date ?? ''
  );
  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    editingEmployee?.employment_type ?? 'full_time'
  );

  const [primaryBranchId, setPrimaryBranchId] = useState(
    editingEmployee?.primary_branch_id ??
      (defaultBranchId && defaultBranchId !== 'ALL' ? defaultBranchId : '')
  );
  const [departmentId, setDepartmentId] = useState(
    editingEmployee?.department_id ?? ''
  );
  const [designationId, setDesignationId] = useState(
    editingEmployee?.designation_id ?? ''
  );
  const [managerId, setManagerId] = useState(editingEmployee?.manager_id ?? '');

  const [profilePhotoRef, setProfilePhotoRef] = useState(
    editingEmployee?.profile_photo_ref ?? ''
  );
  const [emergencyName, setEmergencyName] = useState(
    editingEmployee?.emergency_contact_name ?? ''
  );
  const [emergencyPhone, setEmergencyPhone] = useState(
    editingEmployee?.emergency_contact_phone ?? ''
  );
  const [emergencyRelation, setEmergencyRelation] = useState(
    editingEmployee?.emergency_contact_relation ?? ''
  );

  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const compatibleDepartments = useMemo(() => {
    if (!primaryBranchId) return departments;
    return departments.filter(
      (d) => d.branch_id === null || d.branch_id === primaryBranchId
    );
  }, [departments, primaryBranchId]);

  const handleBranchChange = (nextBranchId: string) => {
    setPrimaryBranchId(nextBranchId);
    if (
      departmentId &&
      nextBranchId &&
      !departments.some(
        (d) =>
          d.id === departmentId &&
          (d.branch_id === null || d.branch_id === nextBranchId)
      )
    ) {
      setDepartmentId('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errors = validateEmployeeInput(
      {
        employee_code: employeeCode,
        first_name: firstName,
        last_name: lastName,
        phone,
        work_email: workEmail || null,
        personal_email: personalEmail || null,
        joining_date: joiningDate,
        primary_branch_id: primaryBranchId,
        manager_id: managerId || null,
      },
      isCreate,
      editingEmployee?.id
    );
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      if (isCreate) {
        await onSubmitCreate({
          employee_code: employeeCode.trim(),
          first_name: firstName.trim(),
          middle_name: middleName.trim() || null,
          last_name: lastName.trim(),
          work_email: workEmail.trim() || null,
          personal_email: personalEmail.trim() || null,
          phone: phone.trim(),
          alternate_phone: alternatePhone.trim() || null,
          date_of_birth: dob.trim() || null,
          gender: (gender as Gender) || null,
          joining_date: joiningDate.trim(),
          employment_type: employmentType,
          primary_branch_id: primaryBranchId,
          department_id: departmentId || null,
          designation_id: designationId || null,
          manager_id: managerId || null,
          profile_photo_ref: profilePhotoRef.trim() || null,
          address_line1: addressLine1.trim() || null,
          city: city.trim() || null,
          state: stateVal.trim() || null,
          country: country.trim() || null,
          postal_code: postalCode.trim() || null,
          emergency_contact_name: emergencyName.trim() || null,
          emergency_contact_phone: emergencyPhone.trim() || null,
          emergency_contact_relation: emergencyRelation.trim() || null,
        });
      } else if (editingEmployee) {
        await onSubmitUpdate(editingEmployee.id, {
          first_name: firstName.trim(),
          middle_name: middleName.trim() || null,
          last_name: lastName.trim(),
          work_email: workEmail.trim() || null,
          personal_email: personalEmail.trim() || null,
          phone: phone.trim(),
          alternate_phone: alternatePhone.trim() || null,
          date_of_birth: dob.trim() || null,
          gender: (gender as Gender) || null,
          employment_type: employmentType,
          primary_branch_id: primaryBranchId,
          department_id: departmentId || null,
          clear_department: Boolean(editingEmployee.department_id && !departmentId),
          designation_id: designationId || null,
          clear_designation: Boolean(
            editingEmployee.designation_id && !designationId
          ),
          manager_id: managerId || null,
          clear_manager: Boolean(editingEmployee.manager_id && !managerId),
          profile_photo_ref: profilePhotoRef.trim() || null,
          address_line1: addressLine1.trim() || null,
          city: city.trim() || null,
          state: stateVal.trim() || null,
          country: country.trim() || null,
          postal_code: postalCode.trim() || null,
          emergency_contact_name: emergencyName.trim() || null,
          emergency_contact_phone: emergencyPhone.trim() || null,
          emergency_contact_relation: emergencyRelation.trim() || null,
        });
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save employee.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isCreate
              ? 'Add New Employee'
              : `Edit Employee — ${editingEmployee.employee_code}`}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {isCreate
              ? 'Create a new DRP IT Services employee record.'
              : 'Employee code and joining date are immutable once created.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          Cancel
        </button>
      </div>

      {submitError && <ErpErrorState title="Save failed" message={submitError} />}

      {/* A. Basic Information */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          A. Basic Information
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isCreate && (
            <ErpFormField
              id="emp-code"
              label="Employee Code"
              required
              error={fieldErrors.employee_code}
            >
              <input
                id="emp-code"
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="e.g. DRP-EMP-010"
                className={INPUT_CLASS}
              />
            </ErpFormField>
          )}
          <ErpFormField
            id="emp-first"
            label="First Name"
            required
            error={fieldErrors.first_name}
          >
            <input
              id="emp-first"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-middle" label="Middle Name">
            <input
              id="emp-middle"
              type="text"
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField
            id="emp-last"
            label="Last Name"
            required
            error={fieldErrors.last_name}
          >
            <input
              id="emp-last"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-gender" label="Gender">
            <select
              id="emp-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Prefer not to specify</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="non_binary">Non-binary</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </ErpFormField>
          <ErpFormField id="emp-dob" label="Date of Birth">
            <input
              id="emp-dob"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
        </div>
      </fieldset>

      {/* B. Contact Information */}
      <fieldset className="space-y-3 border-t border-slate-100 pt-5">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          B. Contact Information
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ErpFormField id="emp-work-email" label="Work Email" error={fieldErrors.work_email}>
            <input
              id="emp-work-email"
              type="email"
              value={workEmail}
              onChange={(e) => setWorkEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField
            id="emp-personal-email"
            label="Personal Email"
            error={fieldErrors.personal_email}
          >
            <input
              id="emp-personal-email"
              type="email"
              value={personalEmail}
              onChange={(e) => setPersonalEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-phone" label="Phone" required error={fieldErrors.phone}>
            <input
              id="emp-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-alt-phone" label="Alternate Phone">
            <input
              id="emp-alt-phone"
              type="text"
              value={alternatePhone}
              onChange={(e) => setAlternatePhone(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-addr" label="Address Line 1">
            <input
              id="emp-addr"
              type="text"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-city" label="City">
            <input
              id="emp-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-state" label="State">
            <input
              id="emp-state"
              type="text"
              value={stateVal}
              onChange={(e) => setStateVal(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-country" label="Country">
            <input
              id="emp-country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-postal" label="Postal Code">
            <input
              id="emp-postal"
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
        </div>
      </fieldset>

      {/* C. Employment Information */}
      <fieldset className="space-y-3 border-t border-slate-100 pt-5">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          C. Employment Information
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {isCreate && (
            <ErpFormField
              id="emp-joining"
              label="Joining Date"
              required
              error={fieldErrors.joining_date}
            >
              <input
                id="emp-joining"
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </ErpFormField>
          )}
          <ErpFormField id="emp-type" label="Employment Type" required>
            <select
              id="emp-type"
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
              className={INPUT_CLASS}
            >
              <option value="full_time">Full-Time</option>
              <option value="part_time">Part-Time</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
            </select>
          </ErpFormField>
        </div>
      </fieldset>

      {/* D. Organization Information */}
      <fieldset className="space-y-3 border-t border-slate-100 pt-5">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          D. Organization Information
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ErpFormField
            id="emp-branch"
            label="Primary Branch"
            required
            error={fieldErrors.primary_branch_id}
          >
            <select
              id="emp-branch"
              value={primaryBranchId}
              onChange={(e) => handleBranchChange(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Select branch...</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </ErpFormField>
          <ErpFormField id="emp-dept" label="Department">
            <select
              id="emp-dept"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Unassigned</option>
              {compatibleDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </ErpFormField>
          <ErpFormField id="emp-desig" label="Designation">
            <select
              id="emp-desig"
              value={designationId}
              onChange={(e) => setDesignationId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Unassigned</option>
              {designations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.title} (L{d.level})
                </option>
              ))}
            </select>
          </ErpFormField>
          <ErpFormField
            id="emp-manager"
            label="Reporting Manager"
            error={fieldErrors.manager_id}
          >
            <select
              id="emp-manager"
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">None</option>
              {managers
                .filter((m) => m.id !== editingEmployee?.id)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.employee_code} — {m.first_name} {m.last_name}
                  </option>
                ))}
            </select>
          </ErpFormField>
        </div>
      </fieldset>

      {/* E. Additional Information */}
      <fieldset className="space-y-3 border-t border-slate-100 pt-5">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          E. Additional Information
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ErpFormField id="emp-photo" label="Profile Photo Reference">
            <input
              id="emp-photo"
              type="text"
              value={profilePhotoRef}
              onChange={(e) => setProfilePhotoRef(e.target.value)}
              placeholder="Optional reference URL or key"
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-emerg-name" label="Emergency Contact Name">
            <input
              id="emp-emerg-name"
              type="text"
              value={emergencyName}
              onChange={(e) => setEmergencyName(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-emerg-phone" label="Emergency Contact Phone">
            <input
              id="emp-emerg-phone"
              type="text"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
          <ErpFormField id="emp-emerg-rel" label="Emergency Contact Relation">
            <input
              id="emp-emerg-rel"
              type="text"
              value={emergencyRelation}
              onChange={(e) => setEmergencyRelation(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
        </div>
      </fieldset>

      <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
        >
          {submitting
            ? 'Saving...'
            : isCreate
              ? 'Create Employee'
              : 'Save Employee'}
        </button>
      </div>
    </form>
  );
}
