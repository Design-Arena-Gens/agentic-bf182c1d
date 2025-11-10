import { NextRequest, NextResponse } from "next/server";

type SingleServiceResult = {
  name: string;
  probability?: number; // for genderize
  age?: number | null; // for agify
  gender?: string | null; // for genderize
  count?: number; // shared by services
  country?: Array<{ country_id: string; probability: number }>; // for nationalize
};

type Prediction = {
  input: string;
  firstName: string;
  age: number | null;
  gender: string | null;
  genderProbability: number | null;
  nationality: Array<{ countryId: string; probability: number }>;
};

function normalizeName(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  // Use the first token as most public APIs expect a single given name
  const firstToken = trimmed.split(/\s+/)[0];
  return firstToken.normalize("NFKD").replace(/[^\p{L}\-']/gu, "").toLowerCase();
}

async function fetchAgify(name: string): Promise<SingleServiceResult> {
  const res = await fetch(`https://api.agify.io?name=${encodeURIComponent(name)}`, {
    // Cache briefly on the edge to avoid rate hitting
    next: { revalidate: 60 },
  });
  if (!res.ok) return { name, age: null } as SingleServiceResult;
  return (await res.json()) as SingleServiceResult;
}

async function fetchGenderize(name: string): Promise<SingleServiceResult> {
  const res = await fetch(`https://api.genderize.io?name=${encodeURIComponent(name)}`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) return { name, gender: null, probability: 0 } as SingleServiceResult;
  return (await res.json()) as SingleServiceResult;
}

async function fetchNationalize(name: string): Promise<SingleServiceResult> {
  const res = await fetch(`https://api.nationalize.io?name=${encodeURIComponent(name)}`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) return { name, country: [] } as SingleServiceResult;
  return (await res.json()) as SingleServiceResult;
}

async function predictForName(rawName: string): Promise<Prediction> {
  const firstName = normalizeName(rawName);
  if (!firstName) {
    return {
      input: rawName,
      firstName: "",
      age: null,
      gender: null,
      genderProbability: null,
      nationality: [],
    };
  }

  const [ageData, genderData, natData] = await Promise.all([
    fetchAgify(firstName),
    fetchGenderize(firstName),
    fetchNationalize(firstName),
  ]);

  return {
    input: rawName,
    firstName,
    age: ageData?.age ?? null,
    gender: genderData?.gender ?? null,
    genderProbability:
      typeof genderData?.probability === "number" ? genderData.probability : null,
    nationality: (natData?.country || [])
      .map((c) => ({ countryId: c.country_id, probability: c.probability }))
      .sort((a, b) => b.probability - a.probability)
      .slice(0, 3),
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const names: string[] = Array.isArray(body?.names) ? body.names : [];
    const limited = names.slice(0, 25); // guard
    const results = await Promise.all(limited.map((n) => predictForName(n)));
    return NextResponse.json({ results });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to compute predictions" },
      { status: 500 }
    );
  }
}

// Optional GET for quick manual checks: /api/predict?names=alice,bob
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const raw = searchParams.get("names") || "";
  const names = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 25);

  const results = await Promise.all(names.map((n) => predictForName(n)));
  return NextResponse.json({ results });
}
