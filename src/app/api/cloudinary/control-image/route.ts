import { v2 as cloudinary } from "cloudinary";
import { NextResponse, NextRequest } from "next/server";

cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const folderParam = searchParams.get("folder");
        const subfolderParam = searchParams.get("subfolder");

        const folderPath =
            folderParam === null && subfolderParam === null
                ? "family/miu_cute"
                : subfolderParam
                  ? `${folderParam ?? "family"}/${subfolderParam}`
                  : (folderParam ?? "family");

        const result = await cloudinary.search
            .expression(`folder:${folderPath}`)
            .sort_by("created_at", "desc")
            .max_results(100)
            .execute();

        return NextResponse.json(result.resources);
    } catch (error: unknown) {
        console.error("Fetch Cloudinary images failed:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to fetch images" },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const { publicId } = await request.json();

        if (!publicId) {
            return NextResponse.json(
                { error: "publicId is required" },
                { status: 400 }
            );
        }

        const result = await cloudinary.uploader.destroy(publicId);

        if (result.result !== "ok") {
            return NextResponse.json(
                {
                    success: false,
                    error: "Image not found or already deleted",
                    result,
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            result,
        });
    } catch (error) {
        console.error("Delete image error:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Failed to delete image",
            },
            {
                status: 500,
            }
        );
    }
}