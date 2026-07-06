import { v2 as cloudinary } from "cloudinary";
import { NextResponse, NextRequest } from "next/server";

cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function GET() {
    try {
        const result = await cloudinary.api.root_folders();
        return NextResponse.json(result.folders);
    } catch (error: unknown) {
        // Log for debugging
        console.error("Fetch Cloudinary folders failed:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to fetch folders" },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        const { albumName } = await req.json();

        const result =
            await cloudinary.api.create_folder(
                `albums/${albumName}`
            );

        return NextResponse.json(result);
    } catch (error: unknown) {
        console.error("Create Cloudinary folder failed:", error);
        return NextResponse.json(
            { error },
            { status: 500 }
        );
    }
}