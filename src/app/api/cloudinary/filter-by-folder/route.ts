import { v2 as cloudinary } from "cloudinary";
import { NextResponse, NextRequest } from "next/server";

cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function GET(req: NextRequest) {
    try {
        const searchParams = req.nextUrl.searchParams;
        const keyword = searchParams.get("keyword")?.toLowerCase() || "";

        const result = await cloudinary.api.root_folders();

        const folders = result.folders.filter((folder: { name: string; }) =>
            folder.name.toLowerCase().includes(keyword)
        );

        return NextResponse.json(folders);
    } catch (error: unknown) {
        console.error("Fetch Cloudinary folders failed:", error);
        return NextResponse.json(
            { error: "Failed to fetch folders" },
            { status: 500 }
        );
    }
}