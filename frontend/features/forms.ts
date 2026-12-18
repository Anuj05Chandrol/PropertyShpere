type Field = {
  key: string;
  title: string;
  type?: string;
  choices?: string[];
  source?: string;
  optional?: boolean;
};
export type Action = {
  id: string;
  section: string;
  title: string;
  roles: string[];
  fields: Field[];
  note?: string;
  path?: string;
};
const field = (key: string, title: string, type?: string): Field => ({
  key,
  title,
  type,
});
const choice = (key: string, title: string, ...choices: string[]): Field => ({
  key,
  title,
  choices,
});
const relation = (
  key: string,
  title: string,
  source: string,
  optional = false,
): Field => ({ key, title, source, optional });
const owner = ["owner", "admin"];
const staff = ["owner", "broker", "admin"];
const renters = ["prospect", "tenant"];
const maintenance = ["owner", "facility", "admin"];
const property = [
  field("name", "Property name"),
  field("city", "City"),
  field("address", "Street address"),
  field("latitude", "Latitude", "number"),
  field("longitude", "Longitude", "number"),
  field("valuation_cents", "Valuation (paise)", "number"),
];
const listing = [
  field("title", "Title"),
  field("description", "Description", "textarea"),
  field("rent_cents", "Monthly rent (paise)", "number"),
];
export const actions: Action[] = [
  {
    id: "property",
    section: "properties",
    title: "Add property",
    roles: owner,
    fields: property,
  },
  {
    id: "edit-property",
    section: "properties",
    title: "Edit property",
    roles: owner,
    fields: [relation("id", "Property", "properties"), ...property],
  },
  {
    id: "assignment",
    section: "properties",
    title: "Assign staff",
    roles: owner,
    fields: [
      relation("property_id", "Property", "properties"),
      field("user_id", "Broker or facility manager ID"),
    ],
  },
  {
    id: "unit",
    section: "units",
    title: "Add unit",
    roles: owner,
    fields: [
      relation("property_id", "Property", "properties"),
      field("label", "Unit label"),
      field("bedrooms", "Bedrooms", "number"),
    ],
  },
  {
    id: "edit-unit",
    section: "units",
    title: "Edit unit",
    roles: owner,
    fields: [
      relation("id", "Unit", "units"),
      field("label", "Unit label"),
      field("bedrooms", "Bedrooms", "number"),
    ],
  },
  {
    id: "listing",
    section: "listings",
    title: "Create listing",
    roles: staff,
    fields: [relation("unit_id", "Unit", "units"), ...listing],
  },
  {
    id: "edit-listing",
    section: "listings",
    title: "Edit listing",
    roles: staff,
    fields: [relation("id", "Listing", "listings"), ...listing],
  },
  {
    id: "listing-status",
    section: "listings",
    title: "Change publication",
    roles: staff,
    fields: [
      relation("id", "Listing", "listings"),
      choice("status", "Status", "draft", "published", "archived"),
    ],
  },
  {
    id: "inquiry",
    section: "inquiries",
    title: "Send inquiry",
    roles: renters,
    fields: [
      field("listing_id", "Listing ID"),
      field("message", "Message", "textarea"),
    ],
  },
  {
    id: "visit",
    section: "site-visits",
    title: "Schedule visit",
    roles: [...renters, ...staff],
    fields: [
      relation("inquiry_id", "Inquiry", "inquiries"),
      field("scheduled_at", "Visit date and time", "datetime-local"),
    ],
  },
  {
    id: "visit-status",
    section: "site-visits",
    title: "Update visit",
    roles: [...renters, ...staff],
    fields: [
      relation("id", "Visit", "site-visits"),
      choice("status", "Status", "confirmed", "completed", "cancelled"),
    ],
  },
  {
    id: "application",
    section: "applications",
    title: "Submit application",
    roles: renters,
    fields: [
      relation("inquiry_id", "Inquiry", "inquiries"),
      { ...field("note", "Application note", "textarea"), optional: true },
    ],
  },
  {
    id: "review",
    section: "applications",
    title: "Review application",
    roles: staff,
    fields: [
      relation("id", "Application", "applications"),
      choice("status", "Status", "review", "approved", "rejected"),
    ],
  },
  {
    id: "lease",
    section: "leases",
    title: "Prepare lease",
    roles: staff,
    fields: [
      relation("application_id", "Approved application", "applications"),
      field("starts_on", "Start date", "date"),
      field("ends_on", "End date (exclusive)", "date"),
      field("rent_cents", "Monthly rent (paise)", "number"),
    ],
  },
  {
    id: "sign",
    section: "leases",
    title: "Complete sandbox contract",
    roles: renters,
    note: "Records consent for the local demonstration.",
    fields: [
      relation("id", "Lease", "leases"),
      field("consent", "Confirm sandbox contract", "checkbox"),
    ],
  },
  {
    id: "activate",
    section: "leases",
    title: "Activate lease",
    roles: staff,
    fields: [relation("id", "Lease", "leases")],
  },
  {
    id: "offer-renewal",
    section: "renewal-offers",
    title: "Offer renewal",
    roles: staff,
    fields: [
      relation("id", "Lease", "leases"),
      field("ends_on", "New end date", "date"),
    ],
  },
  {
    id: "renew",
    section: "renewal-offers",
    title: "Accept renewal",
    roles: ["tenant"],
    fields: [
      relation("id", "Renewal offer", "renewal-offers"),
      field("tenant_confirmation", "Confirm renewal", "checkbox"),
    ],
  },
  {
    id: "pay",
    section: "rent",
    title: "Record sandbox payment",
    roles: ["tenant"],
    path: "/payments/sandbox",
    note: "Records a local test payment.",
    fields: [relation("schedule_id", "Rent installment", "rent")],
  },
  {
    id: "deposit",
    section: "deposits",
    title: "Record deposit",
    roles: owner,
    fields: [
      relation("lease_id", "Lease", "leases"),
      field("amount_cents", "Deposit amount (paise)", "number"),
    ],
  },
  {
    id: "return-deposit",
    section: "deposits",
    title: "Return deposit",
    roles: owner,
    fields: [relation("id", "Deposit", "deposits")],
  },
  {
    id: "maintenance",
    section: "maintenance",
    title: "Request maintenance",
    roles: ["tenant"],
    fields: [
      relation("lease_id", "Lease", "leases"),
      field("description", "Describe the issue", "textarea"),
    ],
  },
  {
    id: "assign",
    section: "maintenance",
    title: "Assign request",
    roles: maintenance,
    fields: [
      relation("id", "Request", "maintenance"),
      field("user_id", "Facility manager ID"),
    ],
  },
  {
    id: "maintenance-status",
    section: "maintenance",
    title: "Update request",
    roles: maintenance,
    fields: [
      relation("id", "Request", "maintenance"),
      choice("status", "Status", "in_progress", "resolved"),
      {
        ...field("cost_cents", "Final cost (paise)", "number"),
        optional: true,
      },
    ],
  },
  {
    id: "document",
    section: "documents",
    title: "Upload document",
    roles: [...renters, ...owner],
    note: "Choose one lease or application. Maximum file size is 1 MiB.",
    fields: [
      relation("lease_id", "Lease", "leases", true),
      relation("application_id", "Application", "applications", true),
      field("base64", "Document", "file"),
    ],
  },
  {
    id: "read-notification",
    section: "notifications",
    title: "Mark as read",
    roles: [...renters, "owner", "broker", "facility", "admin"],
    fields: [relation("id", "Notification", "notifications")],
  },
  {
    id: "retry-job",
    section: "jobs",
    title: "Retry failed job",
    roles: ["admin"],
    fields: [relation("id", "Failed job", "jobs")],
  },
];
const leasing = [
  "listings",
  "inquiries",
  "site-visits",
  "applications",
  "leases",
  "renewal-offers",
  "renewals",
];
const finances = ["rent", "payments", "deposits"];
const renter = ["inquiries", "site-visits", "applications", "leases"];
export const portals: Record<string, string[]> = {
  owner: [
    "properties",
    "units",
    ...leasing,
    ...finances,
    "maintenance",
    "documents",
    "notifications",
  ],
  broker: [...leasing, "rent", "notifications"],
  prospect: [...renter, "documents", "notifications"],
  tenant: [
    ...renter,
    "renewal-offers",
    "renewals",
    ...finances,
    "maintenance",
    "documents",
    "notifications",
  ],
  facility: ["maintenance", "notifications"],
  admin: [
    "users",
    "properties",
    "units",
    ...leasing,
    ...finances,
    "maintenance",
    "documents",
    "notifications",
    "audit",
    "jobs",
  ],
};
export const labels: Record<string, string> = {
  prospect: "Prospective tenant",
  tenant: "Active tenant",
  owner: "Property owner",
  facility: "Facility manager",
  admin: "Administrator",
  broker: "Broker",
  "site-visits": "Site visits",
  rent: "Rent schedule",
  audit: "Audit history",
};
