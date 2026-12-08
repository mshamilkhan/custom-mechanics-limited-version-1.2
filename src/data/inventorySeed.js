/*
  Bundled copy of the inventory (public/inventory/inventory.json).
  Used only as a fallback if the live file can't be fetched.
  The dashboard (/dashboard) edits public/inventory/inventory.json directly.
*/
import data from "../../public/inventory/inventory.json";

export default data.items;
