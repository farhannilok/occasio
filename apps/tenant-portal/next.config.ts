import { createNextConfig } from "@occasio/web/next-config";

// The camera is for the ticket scanner at the gate.
export default createNextConfig({ camera: "(self)" });
