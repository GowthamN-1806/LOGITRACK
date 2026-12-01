import React, { useState, useEffect, useCallback } from 'react';
import { useLogistics } from '../context/LogisticsContext';
import { RoleSelection } from '../components/auth/RoleSelection';
import { RoleLoginForm } from '../components/auth/RoleLoginForm';
import { getRoleConfig } from '../components/auth/roleConfig';

function parseRoleFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  return getRoleConfig(hash) ? hash : null;
}

export function LoginPage() {
  const { login } = useLogistics();
  const [selectedRole, setSelectedRole] = useState(parseRoleFromHash);

  useEffect(() => {
    const onHashChange = () => {
      setSelectedRole(parseRoleFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleSelectRole = useCallback((roleId) => {
    window.location.hash = `#/${roleId}`;
    setSelectedRole(roleId);
  }, []);

  const handleBack = useCallback(() => {
    window.location.hash = '';
    setSelectedRole(null);
  }, []);

  if (selectedRole) {
    return (
      <RoleLoginForm
        roleId={selectedRole}
        onBack={handleBack}
        onLogin={login}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#182B49] flex items-center justify-center overflow-y-auto">
      {/* Full-screen logistics background photo with navy gradient overlay */}
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/logistics-hero.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 bg-gradient-to-br from-[#0F1E36]/90 via-[#182B49]/80 to-[#112A46]/90"
        aria-hidden="true"
      />
      <RoleSelection onSelectRole={handleSelectRole} />
    </div>
  );
}
