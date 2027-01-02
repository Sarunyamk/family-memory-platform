export type FamilySettingsUpdateResult = {
  familyId: string;
  name: string;
  timezone: string;
  settingsRevision: number;
  authorizationRevision: number;
};

export type CreatedFamilyResult = {
  familyId: string;
  name: string;
  timezone: string;
  roles: ["family_owner"];
  settingsRevision: number;
  authorizationRevision: number;
};
