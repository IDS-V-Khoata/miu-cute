import { NextResponse } from "next/server";

export async function POST() {
    try {
        const response = await fetch('https://fakestoreapi.com/products', {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json',
            },
            cache: 'no-store',
        });

        if (!response.ok) {
            throw new Error(`FakeStore API responded with ${response.status}`);
        }

        const data = await response.json();
        return NextResponse.json(data);
    } catch (error) {
        console.error("Shopping API error:", error);
        return NextResponse.json(
            { error: "API Shopping failed" },
            { status: 500 }
        );
    }
}





