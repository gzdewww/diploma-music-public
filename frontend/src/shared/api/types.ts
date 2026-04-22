export interface ApiErrorPayload {
  message: string;
}

export interface ApiEnvelope<T> {
  data: T;
}
