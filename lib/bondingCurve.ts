export function buyTokens(
  solIn: number,
  solReserve: number,
  tokenReserve: number
) {
  const k = solReserve * tokenReserve;

  const newSolReserve = solReserve + solIn;
  const newTokenReserve = k / newSolReserve;

  const tokensOut = tokenReserve - newTokenReserve;
  const newPrice = newSolReserve / newTokenReserve;

  return {
    tokensOut,
    newSolReserve,
    newTokenReserve,
    newPrice,
  };
}

export function sellTokens(
  tokensIn: number,
  solReserve: number,
  tokenReserve: number
) {
  const k = solReserve * tokenReserve;

  const newTokenReserve = tokenReserve + tokensIn;
  const newSolReserve = k / newTokenReserve;

  const solOut = solReserve - newSolReserve;
  const newPrice = newSolReserve / newTokenReserve;

  return {
    solOut,
    newSolReserve,
    newTokenReserve,
    newPrice,
  };
}