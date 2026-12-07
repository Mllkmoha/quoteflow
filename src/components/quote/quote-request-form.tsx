"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

type ApiResult = {
  error?: string;
  message?: string;
};

const inputClassName =
  "mt-2 h-12 w-full rounded-xl border border-border bg-white px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/75 hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-surface-muted";

const labelClassName = "block text-xs font-semibold text-foreground";

function getServerErrorMessage(result: ApiResult | null) {
  if (typeof result?.error === "string") return result.error;
  if (typeof result?.message === "string") return result.message;
  return "We could not submit your request. Please try again.";
}

export function QuoteRequestForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  const submissionInFlightRef = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submissionInFlightRef.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    const annualConsumption = Number(
      formData.get("annualElectricityConsumptionKwh"),
    );
    const monthlyBillValue = String(
      formData.get("monthlyElectricityBill") ?? "",
    ).trim();

    const payload = {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      city: String(formData.get("city") ?? "").trim(),
      postcode: String(formData.get("postcode") ?? "").trim(),
      propertyType: String(formData.get("propertyType") ?? ""),
      annualElectricityConsumptionKwh: annualConsumption,
      monthlyElectricityBill:
        monthlyBillValue === "" ? null : Number(monthlyBillValue),
    };

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }

    submissionInFlightRef.current = true;
    setIsSubmitting(true);
    setFormError(null);

    try {
      const response = await fetch("/api/quote-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...payload,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | ApiResult
        | null;

      if (!response.ok) {
        if (response.status === 429) {
          setFormError(
            "There have been too many attempts. Please wait a little before trying again.",
          );
        } else if (response.status === 503) {
          setFormError(
            "Our quote service is temporarily unavailable. Your details have not been confirmed as submitted. Please try again shortly.",
          );
        } else if (response.status === 409) {
          setFormError(
            "This form session has already been used with different details. Reload this page before starting a new request.",
          );
        } else {
          setFormError(getServerErrorMessage(result));
        }

        return;
      }

      setIsSubmitted(true);
    } catch {
      setFormError(
        "We could not reach the quote service. Check your connection and try again. Your form details are still here.",
      );
    } finally {
      submissionInFlightRef.current = false;
      setIsSubmitting(false);
    }
  }

  function handleStartAnotherRequest() {
    formRef.current?.reset();
    idempotencyKeyRef.current = null;
    setFormError(null);
    setIsSubmitted(false);
  }

  if (isSubmitted) {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border border-border bg-surface p-6 shadow-[0_16px_48px_rgba(23,43,42,0.07)] sm:p-9"
      >
        <div className="flex size-14 items-center justify-center rounded-2xl bg-success-soft text-success">
          <CheckCircle2 size={29} strokeWidth={1.8} />
        </div>

        <p className="mt-7 text-[11px] font-semibold uppercase tracking-[0.16em] text-success">
          Request received
        </p>

        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          Thank you for getting in touch.
        </h2>

        <p className="mt-3 max-w-md text-sm leading-6 text-muted">
          Your solar enquiry has been received. The details you provided are
          now available for review.
        </p>

        <div className="mt-7 rounded-xl border border-border bg-background p-4">
          <p className="text-xs font-semibold text-foreground">
            What happens next?
          </p>
          <p className="mt-1.5 text-xs leading-5 text-muted">
            Your property details and energy usage can help the installation
            team understand your enquiry and prepare the next steps.
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartAnotherRequest}
          className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:bg-primary-soft"
        >
          <RefreshCw size={14} />
          Start another request
        </button>
      </section>
    );
  }

  return (
    <section
      id="quote-form"
      className="rounded-2xl border border-border bg-surface p-5 shadow-[0_16px_48px_rgba(23,43,42,0.07)] sm:p-8"
    >
      <div className="flex flex-col gap-2 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            Your solar enquiry
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Tell us about your property
          </h2>
          <p className="mt-2 text-xs leading-5 text-muted">
            Complete the details below so your enquiry can be reviewed.
          </p>
        </div>

        <span className="mt-1 inline-flex w-fit shrink-0 items-center rounded-full border border-border bg-background px-3 py-1.5 text-[10px] font-medium text-muted">
          Takes about 2 minutes
        </span>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        className="pt-6"
      >
        <fieldset
          disabled={isSubmitting}
          className="min-w-0 space-y-7 disabled:opacity-80"
        >
          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-[11px] font-bold text-primary">
                01
              </span>
              <h3 className="text-sm font-semibold text-foreground">
                Contact details
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClassName}>
                Full name
                <input
                  className={inputClassName}
                  name="name"
                  type="text"
                  placeholder="Your full name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={255}
                  required
                />
              </label>

              <label className={labelClassName}>
                Email address
                <input
                  className={inputClassName}
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={255}
                  required
                />
              </label>

              <label className={labelClassName}>
                Phone number
                <input
                  className={inputClassName}
                  name="phone"
                  type="tel"
                  placeholder="+49 123 456789"
                  autoComplete="tel"
                  minLength={6}
                  maxLength={50}
                  required
                />
              </label>

              <label className={labelClassName}>
                City
                <input
                  className={inputClassName}
                  name="city"
                  type="text"
                  placeholder="e.g. Berlin"
                  autoComplete="address-level2"
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>

              <label className={`${labelClassName} sm:col-span-2`}>
                Postcode
                <input
                  className={inputClassName}
                  name="postcode"
                  type="text"
                  placeholder="e.g. 10115"
                  autoComplete="postal-code"
                  minLength={2}
                  maxLength={20}
                  required
                />
              </label>
            </div>
          </div>

          <div className="border-t border-border pt-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-7 items-center justify-center rounded-lg bg-solar-accent-soft text-[11px] font-bold text-solar-accent-foreground">
                02
              </span>
              <h3 className="text-sm font-semibold text-foreground">
                Property and energy usage
              </h3>
            </div>

            <div className="space-y-4">
              <label className={labelClassName}>
                Property type
                <select
                  className={`${inputClassName} appearance-none`}
                  name="propertyType"
                  defaultValue=""
                  required
                >
                  <option value="" disabled>
                    Select your property type
                  </option>
                  <option value="DETACHED_HOUSE">Detached house</option>
                  <option value="SEMI_DETACHED_HOUSE">
                    Semi-detached house
                  </option>
                  <option value="TERRACED_HOUSE">Terraced house</option>
                  <option value="APARTMENT">Apartment</option>
                  <option value="OTHER">Other / not sure</option>
                </select>
              </label>

              <label className={labelClassName}>
                Annual electricity consumption
                <span className="relative mt-2 block">
                  <input
                    className={`${inputClassName} pr-16`}
                    name="annualElectricityConsumptionKwh"
                    type="number"
                    inputMode="numeric"
                    placeholder="e.g. 5100"
                    min={1}
                    max={100000}
                    step={1}
                    required
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-muted-foreground">
                    kWh/year
                  </span>
                </span>
                <span className="mt-1.5 block text-[11px] font-normal leading-5 text-muted-foreground">
                  You can usually find this on your annual electricity bill.
                </span>
              </label>

              <label className={labelClassName}>
                Monthly electricity bill
                <span className="relative mt-2 block">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-muted-foreground">
                    €
                  </span>
                  <input
                    className={`${inputClassName} pl-8 pr-16`}
                    name="monthlyElectricityBill"
                    type="number"
                    inputMode="decimal"
                    placeholder="e.g. 120"
                    min={0}
                    max={100000}
                    step="0.01"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-muted-foreground">
                    Optional
                  </span>
                </span>
              </label>
            </div>
          </div>
        </fieldset>

        {formError && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3"
          >
            <p className="text-xs leading-5 text-danger">{formError}</p>
          </div>
        )}

        <div className="mt-7 border-t border-border pt-6">
          <p className="text-[11px] leading-5 text-muted">
            By submitting this form, you are asking to be contacted about your
            residential solar enquiry.
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(21,94,99,0.18)] transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-wait disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Sending your request...
              </>
            ) : (
              <>
                Submit quote request
                <ArrowRight size={16} />
              </>
            )}
          </button>

          <p className="mt-3 text-center text-[10px] leading-5 text-muted-foreground">
            Your request is sent securely through the QuoteFlow enquiry form.
          </p>
        </div>
      </form>
    </section>
  );
}
