export type TargetBuyerQueryArg = {
  targetBuyerId?: string;
};

export const buildTargetBuyerQuery = (basePath: string, arg?: TargetBuyerQueryArg | void) => {
  if (!arg?.targetBuyerId) {
    return basePath;
  }

  const searchParams = new URLSearchParams({ targetBuyerId: arg.targetBuyerId });
  return `${basePath}?${searchParams.toString()}`;
};
