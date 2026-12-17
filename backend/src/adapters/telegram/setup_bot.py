from __future__ import annotations

import argparse
import asyncio

from adapters.telegram.client import TelegramClient, TelegramNotifyError
from domain.services.telegram_bot import COMMANDS


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=(
            "Configure the IncidentFlow Telegram bot for long polling. "
            "Outgoing incident alerts do not require a webhook."
        )
    )
    parser.add_argument(
        "--delete-webhook",
        action="store_true",
        help="Call deleteWebhook so getUpdates long polling can start",
    )
    parser.add_argument(
        "--drop-pending-updates",
        action="store_true",
        help="With --delete-webhook, discard updates queued while the bot was offline",
    )
    parser.add_argument(
        "--set-commands",
        action="store_true",
        help="Publish the bot command menu with setMyCommands",
    )
    parser.add_argument(
        "--info",
        action="store_true",
        help="Print getWebhookInfo output",
    )
    return parser


async def run(args: argparse.Namespace) -> int:
    client = TelegramClient()
    try:
        info = await client.get_webhook_info()
        active_url = info.get("url") or ""
        print(f"Active webhook: {active_url or 'none'}")
        if args.info and info:
            print(f"Webhook info: {info}")

        if args.delete_webhook:
            result = await client.delete_webhook(
                drop_pending_updates=args.drop_pending_updates
            )
            print(f"deleteWebhook: {result}")

        if args.set_commands:
            result = await client.set_my_commands(COMMANDS)
            print(f"setMyCommands: {result} ({len(COMMANDS)} commands)")

        if not args.delete_webhook and not args.set_commands:
            print(
                "No changes requested. Use --delete-webhook and --set-commands "
                "before starting the poller."
            )
    except TelegramNotifyError as exc:
        print(f"Telegram bot setup failed: {exc}")
        return 1
    return 0


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    return asyncio.run(run(args))


if __name__ == "__main__":
    raise SystemExit(main())
