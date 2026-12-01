import React, { useState } from 'react';
import { Truck, Users, Plus, Pencil, Trash2, CheckCircle2, Clock, Phone, CreditCard } from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { VehicleVisual } from '../components/ui/VehicleVisual';

const VEHICLE_TYPES = [
  'Heavy Truck (16T)',
  'Container Carrier (20T)',
  'Rail Freight Wagon (30T)',
  'Refrigerated Van (5T)',
  'Air Cargo Express (4T)',
];

const EMPTY_VEHICLE = {
  regNumber: '',
  type: VEHICLE_TYPES[0],
  transportMode: 'Road',
  capacity: '16 Tons',
  capacityKg: 16000,
  availability: 'Available',
};

const EMPTY_DRIVER = {
  name: '',
  contact: '',
  licenseNumber: '',
  availability: 'Available',
};

export function FleetPage() {
  const {
    vehicles,
    drivers,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    addDriver,
    updateDriver,
    deleteDriver,
  } = useLogistics();

  const [tab, setTab] = useState('vehicles');
  const [vehicleModal, setVehicleModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [vForm, setVForm] = useState(EMPTY_VEHICLE);

  const [driverModal, setDriverModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [dForm, setDForm] = useState(EMPTY_DRIVER);

  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setVForm(EMPTY_VEHICLE);
    setFormError('');
    setVehicleModal(true);
  };

  const openEditVehicle = (v) => {
    setEditingVehicle(v);
    setVForm({
      regNumber: v.regNumber,
      type: v.type,
      transportMode: v.transportMode || 'Road',
      capacity: v.capacity,
      capacityKg: v.capacityKg || 10000,
      availability: v.availability,
    });
    setFormError('');
    setVehicleModal(true);
  };

  const submitVehicle = async (e) => {
    e.preventDefault();
    if (!vForm.regNumber.trim() || !vForm.capacity.trim()) {
      setFormError('Registration number and capacity are required.');
      return;
    }
    const res = editingVehicle
      ? await updateVehicle(editingVehicle.id, vForm)
      : await addVehicle(vForm);
    if (res.ok) setVehicleModal(false);
    else setFormError(res.error || 'Failed to save vehicle');
  };

  const openAddDriver = () => {
    setEditingDriver(null);
    setDForm(EMPTY_DRIVER);
    setFormError('');
    setDriverModal(true);
  };

  const openEditDriver = (d) => {
    setEditingDriver(d);
    setDForm({
      name: d.name,
      contact: d.contact,
      licenseNumber: d.licenseNumber,
      availability: d.availability,
    });
    setFormError('');
    setDriverModal(true);
  };

  const submitDriver = async (e) => {
    e.preventDefault();
    if (!dForm.name.trim() || !dForm.contact.trim() || !dForm.licenseNumber.trim()) {
      setFormError('Name, contact number, and license number are required.');
      return;
    }
    const res = editingDriver
      ? await updateDriver(editingDriver.id, dForm)
      : await addDriver(dForm);
    if (res.ok) setDriverModal(false);
    else setFormError(res.error || 'Failed to save driver');
  };

  return (
    <div className="space-y-6">
      {/* Fleet Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Vehicles', value: vehicles.length, icon: Truck, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
          { label: 'Vehicles Available', value: vehicles.filter((v) => v.availability === 'Available').length, icon: CheckCircle2, accent: 'text-[#0D8A7C] bg-[#12B8A6]/15' },
          { label: 'Total Drivers', value: drivers.length, icon: Users, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
          { label: 'Drivers On Trip', value: drivers.filter((d) => d.availability === 'On Trip').length, icon: Clock, accent: 'text-[#D96B18] bg-[#FF9B55]/20' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-[#DCE4F0] rounded-2xl p-5 flex items-center justify-between shadow-xs">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-[#63738A]">{c.label}</p>
                <p className="text-3xl font-extrabold text-[#182B49] mt-1.5 tabular-nums">{c.value}</p>
              </div>
              <div className={`p-3 rounded-2xl ${c.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#DCE4F0] rounded-2xl p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('vehicles')}
            className={`min-h-[48px] px-5 inline-flex items-center gap-2.5 rounded-xl text-[15px] font-bold cursor-pointer transition-colors ${
              tab === 'vehicles'
                ? 'bg-[#E9F0FF] text-[#2457E6]'
                : 'text-[#63738A] hover:text-[#182B49] hover:bg-[#F5F7FA]'
            }`}
          >
            <Truck className="w-5 h-5" /> Vehicles ({vehicles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('drivers')}
            className={`min-h-[48px] px-5 inline-flex items-center gap-2.5 rounded-xl text-[15px] font-bold cursor-pointer transition-colors ${
              tab === 'drivers'
                ? 'bg-[#E9F0FF] text-[#2457E6]'
                : 'text-[#63738A] hover:text-[#182B49] hover:bg-[#F5F7FA]'
            }`}
          >
            <Users className="w-5 h-5" /> Drivers ({drivers.length})
          </button>
        </div>

        <button
          type="button"
          onClick={tab === 'vehicles' ? openAddVehicle : openAddDriver}
          className="min-h-[48px] px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] cursor-pointer shadow-sm shadow-[#2457E6]/25"
        >
          <Plus className="w-5 h-5" />
          {tab === 'vehicles' ? 'Add Vehicle' : 'Add Driver'}
        </button>
      </div>

      {tab === 'vehicles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className="bg-white border border-[#DCE4F0] rounded-2xl p-6 flex flex-col justify-between shadow-xs hover:border-[#2457E6]/40 transition-colors"
            >
              <div>
                <div className="relative">
                  <VehicleVisual transportMode={v.transportMode || 'Road'} size="banner" />
                  <span className="absolute top-3 left-3 text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white/95 text-[#2457E6] shadow-xs">
                    {v.id}
                  </span>
                  <div className="absolute top-3 right-3">
                    <StatusBadge status={v.availability} />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <h3 className="text-xl font-extrabold text-[#182B49]">{v.regNumber}</h3>
                  <StatusBadge status={v.transportMode || 'Road'} />
                </div>
                <p className="text-sm text-[#63738A] mt-1">{v.type}</p>

                <div className="mt-4 p-3.5 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] flex items-center justify-between text-sm">
                  <span className="text-[#63738A] font-medium">Payload Capacity</span>
                  <span className="font-bold text-[#182B49] tabular-nums">
                    {v.capacity} ({Number(v.capacityKg || 10000).toLocaleString('en-IN')} kg)
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#DCE4F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEditVehicle(v)}
                  className="min-h-[42px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ type: 'vehicle', item: v })}
                  className="min-h-[42px] px-3 rounded-xl bg-[#FEE2E2] text-[#BE123C] hover:bg-[#FECDD3] cursor-pointer"
                  title="Delete vehicle"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'drivers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {drivers.map((d) => {
            const initials = d.name
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase();
            return (
              <div
                key={d.id}
                className="bg-white border border-[#DCE4F0] rounded-2xl p-6 flex flex-col justify-between shadow-xs hover:border-[#2457E6]/40 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#2457E6] to-[#12B8A6] text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div>
                        <span className="text-xs font-mono font-bold text-[#2457E6]">{d.id}</span>
                        <h3 className="text-xl font-bold text-[#182B49]">{d.name}</h3>
                      </div>
                    </div>
                    <StatusBadge status={d.availability} />
                  </div>

                  <div className="mt-5 space-y-2.5 text-sm">
                    <div className="p-3 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-[#2457E6] shrink-0" />
                      <span className="font-semibold text-[#182B49] tabular-nums">{d.contact}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] flex items-center gap-2.5">
                      <CreditCard className="w-4 h-4 text-[#12B8A6] shrink-0" />
                      <span className="font-mono text-xs font-semibold text-[#63738A]">
                        {d.licenseNumber}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#DCE4F0] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditDriver(d)}
                    className="min-h-[42px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'driver', item: d })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#FEE2E2] text-[#BE123C] hover:bg-[#FECDD3] cursor-pointer"
                    title="Delete driver"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Vehicle Modal */}
      <Modal
        isOpen={vehicleModal}
        onClose={() => setVehicleModal(false)}
        title={editingVehicle ? `Edit Vehicle ${editingVehicle.id}` : 'Add Fleet Vehicle'}
      >
        <form onSubmit={submitVehicle} className="space-y-4">
          {formError && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm text-[#BE123C]">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Registration / Unit ID *
            </label>
            <input
              type="text"
              value={vForm.regNumber}
              onChange={(e) => setVForm({ ...vForm, regNumber: e.target.value })}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Transport Mode
              </label>
              <select
                value={vForm.transportMode}
                onChange={(e) => setVForm({ ...vForm, transportMode: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              >
                <option value="Road">Road</option>
                <option value="Rail">Rail</option>
                <option value="Air">Air</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Max Capacity (kg)
              </label>
              <input
                type="number"
                value={vForm.capacityKg}
                onChange={(e) => setVForm({ ...vForm, capacityKg: Number(e.target.value) })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">Vehicle Type</label>
            <select
              value={vForm.type}
              onChange={(e) => setVForm({ ...vForm, type: e.target.value })}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            >
              {VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Display Capacity *
            </label>
            <input
              type="text"
              value={vForm.capacity}
              onChange={(e) => setVForm({ ...vForm, capacity: e.target.value })}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Availability Status
            </label>
            <select
              value={vForm.availability}
              onChange={(e) => setVForm({ ...vForm, availability: e.target.value })}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            >
              <option value="Available">Available</option>
              <option value="On Trip">On Trip</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE4F0]">
            <button
              type="button"
              onClick={() => setVehicleModal(false)}
              className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white cursor-pointer"
            >
              {editingVehicle ? 'Save Changes' : 'Add Vehicle'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Driver Modal */}
      <Modal
        isOpen={driverModal}
        onClose={() => setDriverModal(false)}
        title={editingDriver ? `Edit Driver ${editingDriver.id}` : 'Add Driver'}
      >
        <form onSubmit={submitDriver} className="space-y-4">
          {formError && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm text-[#BE123C]">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Driver Name *
            </label>
            <input
              type="text"
              value={dForm.name}
              onChange={(e) => setDForm({ ...dForm, name: e.target.value })}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Contact Number *
            </label>
            <input
              type="text"
              value={dForm.contact}
              onChange={(e) => setDForm({ ...dForm, contact: e.target.value })}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              License Number *
            </label>
            <input
              type="text"
              value={dForm.licenseNumber}
              onChange={(e) => setDForm({ ...dForm, licenseNumber: e.target.value })}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Availability Status
            </label>
            <select
              value={dForm.availability}
              onChange={(e) => setDForm({ ...dForm, availability: e.target.value })}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            >
              <option value="Available">Available</option>
              <option value="On Trip">On Trip</option>
              <option value="Off Duty">Off Duty</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE4F0]">
            <button
              type="button"
              onClick={() => setDriverModal(false)}
              className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white cursor-pointer"
            >
              {editingDriver ? 'Save Changes' : 'Add Driver'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'vehicle') deleteVehicle(deleteTarget.item.id);
          else deleteDriver(deleteTarget.item.id);
        }}
        title={`Delete ${deleteTarget?.type === 'vehicle' ? 'Vehicle' : 'Driver'}`}
        message={`Remove ${
          deleteTarget?.type === 'vehicle' ? deleteTarget.item.regNumber : deleteTarget?.item.name
        }?`}
      />
    </div>
  );
}
