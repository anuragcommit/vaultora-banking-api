import { Fragment, useState } from "react";
import { toast } from "sonner";
import { updateProfession, errorText } from "./api";
import { useSession } from "./store";
import "./profile.css";

export const personal = [
  "dateOfBirth",
  "gender",
  "mobileNumber",
  "nationality",
];
export const work = ["occupation", "employmentType", "incomeRange"];
export const financial = [...work, "vaultoraId"];
const labels = {
  dateOfBirth: "Date of birth",
  gender: "Gender",
  mobileNumber: "Mobile number",
  nationality: "Nationality",
  occupation: "Occupation",
  employmentType: "Employment type",
  incomeRange: "Income range",
  vaultoraId: "Vaultora ID",
  customerId: "Customer ID",
  email: "Registered email",
  name: "Full name",
  profileStatus: "Profile status",
};
const options = {
  gender: {
    MALE: "Male",
    FEMALE: "Female",
    OTHER: "Other",
    PREFER_NOT_TO_SAY: "Prefer not to say",
  },
  employmentType: {
    SALARIED: "Salaried",
    SELF_EMPLOYED: "Self-employed",
    STUDENT: "Student",
    BUSINESS: "Business",
    UNEMPLOYED: "Unemployed",
    RETIRED: "Retired",
    OTHER: "Other",
  },
  incomeRange: {
    "BELOW_2.5L": "Below ₹2.5 lakh",
    "2.5L_TO_5L": "₹2.5–5 lakh",
    "5L_TO_10L": "₹5–10 lakh",
    "10L_TO_25L": "₹10–25 lakh",
    ABOVE_25L: "Above ₹25 lakh",
  },
  profileStatus: {
    INCOMPLETE: "Incomplete",
    IN_PROGRESS: "In progress",
    COMPLETED: "Completed",
  },
};

export function valuesFor(fields, source) {
  return Object.fromEntries(
    fields.map((key) => {
      let value = source[key]?.trim() ?? "";
      if (key === "dateOfBirth") value = value.slice(0, 10);
      if (key === "vaultoraId") value = value.toLowerCase();
      return [key, value];
    }),
  );
}
export function validate(key, value) {
  if (!value) return labels[key] + " is required.";
  if (options[key] && !Object.hasOwn(options[key], value))
    return "Choose a valid option.";
  if (key === "mobileNumber" && !/^[6-9]\d{9}$/.test(value))
    return "Enter 10 digits starting with 6–9.";
  if (key === "vaultoraId" && !/^[a-z0-9._-]{3,30}@vaultora$/.test(value))
    return "Use 3–30 letters, digits, dots, underscores or hyphens before @vaultora.";
  if (key === "dateOfBirth") {
    const date = new Date(value);
    if (
      !/^\d{4}-\d\d-\d\d$/.test(value) ||
      isNaN(date.getTime()) ||
      !date.toISOString().startsWith(value)
    )
      return "Enter a valid calendar date.";
    const today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());
    if (value > today) return "Date of birth cannot be in the future.";
    if (value > String(Number(today.slice(0, 4)) - 18) + today.slice(4))
      return "You must be at least 18 years old.";
  }
}
export function Details({ fields, data, privacy }) {
  return (
    <dl>
      {fields.map((key) => (
        <Fragment key={key}>
          <dt>{labels[key]}</dt>
          <dd>
            {privacy
              ? "••••"
              : options[key]?.[data[key]] ||
                (key === "dateOfBirth" ? data[key]?.slice(0, 10) : data[key]) ||
                "—"}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}

export function Fields({ fields, values, setValues, submitted }) {
  const [touched, touch] = useState({});
  const clean = valuesFor(fields, values);
  return (
    <div className="profile-fields">
      {fields.map((key) => {
        const error =
          (submitted ||
            touched[key] ||
            (key === "vaultoraId" && values[key])) &&
          validate(key, clean[key]);
        const props = {
          id: key,
          name: key,
          value: values[key],
          required: true,
          "aria-invalid": !!error,
          "aria-describedby": error ? key + "-error" : undefined,
          onBlur: () => touch({ ...touched, [key]: true }),
          onChange: (e) => setValues({ ...values, [key]: e.target.value }),
        };
        return (
          <div key={key}>
            <label htmlFor={key}>{labels[key]}</label>
            <div className="field">
              {key === "vaultoraId" ? (
                <>
                  {" "}
                  <input
                    {...props}
                    value={values[key].split("@")[0]}
                    onChange={(e) => {
                      const v = e.target.value.split("@")[0];
                      setValues({ ...values, [key]: v ? v + "@vaultora" : "" });
                    }}
                    placeholder="your.name"
                    autoCapitalize="none"
                    aria-label="Vaultora ID"
                  />{" "}
                  <span className="idSuffix">@vaultora</span>
                </>
              ) : options[key] ? (
                <select {...props}>
                  <option value="">Choose…</option>
                  {Object.entries(options[key]).map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...props}
                  type={
                    key === "dateOfBirth"
                      ? "date"
                      : key === "mobileNumber"
                        ? "tel"
                        : "text"
                  }
                  inputMode={key === "mobileNumber" ? "numeric" : undefined}
                  placeholder={
                    key === "vaultoraId" ? "your.name@vaultora" : undefined
                  }
                />
              )}
            </div>
            {error && (
              <small role="alert" id={key + "-error"}>
                {error}
              </small>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function Profession({ privacy }) {
  const { profile, setProfile } = useSession();
  const [draft, set] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function save(e) {
    e.preventDefault();
    const body = valuesFor(work, draft);
    if (busy || work.some((key) => validate(key, body[key]))) return;
    wait(true);
    fail("");
    try {
      const { data } = await updateProfession(body);
      setProfile(data);
      set(null);
      toast.success("Professional details saved");
    } catch (err) {
      fail(errorText(err));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel stack">
      <div className="row">
        <h3>Professional details</h3>
        {!privacy && !draft && profile.profileStatus === "COMPLETED" && (
          <button
            className="accent"
            onClick={() => {
              fail("");
              set(valuesFor(work, profile));
            }}
          >
            Edit details
          </button>
        )}
      </div>
      {draft && !privacy ? (
        <form noValidate onSubmit={save}>
          <fieldset disabled={busy} className="stack">
            <Fields fields={work} values={draft} setValues={set} submitted />
            {error && <small role="alert">{error}</small>}
            <div className="row">
              <button
                className="btn secondary"
                type="button"
                onClick={() => set(null)}
              >
                Cancel
              </button>
              <button className="btn">
                {busy ? "Saving…" : "Save details"}
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <Details fields={work} data={profile} privacy={privacy} />
      )}
    </section>
  );
}
