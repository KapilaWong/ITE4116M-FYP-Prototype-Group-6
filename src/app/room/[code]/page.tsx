import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { loadRoomState } from "@server/table-service";
import { TableClient } from "@/components/table/table-client";
import { PixelLinkButton, PixelPanel } from "@/components/ui/pixel";

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  const { code } = await params;
  const roomCode = decodeURIComponent(code).toUpperCase();

  if (!user) redirect(`/login?next=/room/${roomCode}`);

  const room = await prisma.room.findUnique({
    where: { code: roomCode },
    include: { members: true, board: true },
  });

  if (!room) notFound();

  const isHost = room.hostId === user.id || user.role === "ADMIN";
  let role: "GM" | "PLAYER" = isHost ? "GM" : "PLAYER";

  if (!isHost) {
    const member = room.members.find((entry) => entry.userId === user.id);

    if (!member) {
      if (room.privacy !== "PUBLIC") {
        return (
          <div className="mx-auto grid min-h-[calc(100vh-64px)] max-w-lg place-items-center px-4">
            <PixelPanel className="p-6 text-center" eyebrow="Private table" title="This door is sealed">
              <p className="mt-2 text-[17px] text-[#5f4e38]">
                “{room.title}” is private. Ask the host for the room code, then join from the hall.
              </p>
              <PixelLinkButton href="/hall" className="mt-4">
                Back to the hall
              </PixelLinkButton>
            </PixelPanel>
          </div>
        );
      }

      if (room.members.length + 1 >= room.maxPlayers) {
        return (
          <div className="mx-auto grid min-h-[calc(100vh-64px)] max-w-lg place-items-center px-4">
            <PixelPanel className="p-6 text-center" eyebrow="Full house" title="Every seat is taken">
              <p className="mt-2 text-[17px] text-[#5f4e38]">
                “{room.title}” has no room at the table right now.
              </p>
              <PixelLinkButton href="/hall" className="mt-4">
                Back to the hall
              </PixelLinkButton>
            </PixelPanel>
          </div>
        );
      }

      await prisma.roomMember.create({
        data: { roomId: room.id, userId: user.id, role: "PLAYER" },
      });

      await prisma.chatMessage.create({
        data: {
          roomId: room.id,
          authorName: "Chronicle",
          kind: "SYSTEM",
          body: `${user.displayName} took a seat at the table.`,
        },
      });
    }

    role = "PLAYER";
  }

  const state = await loadRoomState(room.id, { userId: user.id, role });
  if (!state) notFound();

  return <TableClient initialState={state} />;
}
