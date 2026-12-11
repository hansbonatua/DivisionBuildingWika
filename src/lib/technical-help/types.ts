// Public (authenticated) shape of a Technical Help link.
//
// Dependency-free on purpose: the dashboard layout (server) and the robot
// dialog (client) both import this type, so it must not drag in the database
// client. `createdBy` and the raw actor ids never leave the server — the UI only
// needs something to render plus who/when.
export type TechnicalHelpLinkDto = {
  id: string;
  name: string;
  url: string;
  sortOrder: number;
  updatedAt: string;
  updatedByName: string | null;
};
