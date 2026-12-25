import type { Instrumentation } from "next";
import { reportError } from "@/lib/observability/report";

/** Every uncaught error on the server. The route pattern is reported, not the address, which can hold an id or a search. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  await reportError(`${context.routeType} ${context.routePath}`, error);
};
