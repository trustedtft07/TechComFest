"use client";

import { NewProgramForm } from "@/components/opd/NewProgramForm";
import { RoleGate } from "@/components/panel/RoleGate";

export function NewProgramScreen() {
  return (
    <RoleGate
      role="agency_admin"
      panelName="Panel OPD"
      nextPath="/opd/program/baru"
    >
      {(user) => <NewProgramForm user={user} />}
    </RoleGate>
  );
}
