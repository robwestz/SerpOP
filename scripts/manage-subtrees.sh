#!/bin/bash
# Git Subtree Management Script for BACOWR and SEI-X Services
# Usage: ./scripts/manage-subtrees.sh [pull|push] [bacowr|sei-x|all]

set -e

BACOWR_REMOTE="https://github.com/robwestz/bacowr.git"
SEIX_REMOTE="https://github.com/robwestz/sei-x.git"
BRANCH="main"

function pull_bacowr() {
    echo "📥 Pulling updates from BACOWR..."
    git subtree pull --prefix=services/bacowr "$BACOWR_REMOTE" "$BRANCH" --squash
    echo "✅ BACOWR updated"
}

function pull_seix() {
    echo "📥 Pulling updates from SEI-X..."
    git subtree pull --prefix=services/sei-x "$SEIX_REMOTE" "$BRANCH" --squash
    echo "✅ SEI-X updated"
}

function push_bacowr() {
    echo "📤 Pushing changes to BACOWR..."
    git subtree push --prefix=services/bacowr "$BACOWR_REMOTE" "$BRANCH"
    echo "✅ BACOWR changes pushed"
}

function push_seix() {
    echo "📤 Pushing changes to SEI-X..."
    git subtree push --prefix=services/sei-x "$SEIX_REMOTE" "$BRANCH"
    echo "✅ SEI-X changes pushed"
}

COMMAND=${1:-help}
SERVICE=${2:-all}

case $COMMAND in
    pull)
        if [ "$SERVICE" = "all" ] || [ "$SERVICE" = "bacowr" ]; then
            pull_bacowr
        fi
        if [ "$SERVICE" = "all" ] || [ "$SERVICE" = "sei-x" ]; then
            pull_seix
        fi
        ;;
    push)
        if [ "$SERVICE" = "all" ] || [ "$SERVICE" = "bacowr" ]; then
            push_bacowr
        fi
        if [ "$SERVICE" = "all" ] || [ "$SERVICE" = "sei-x" ]; then
            push_seix
        fi
        ;;
    help|*)
        echo "Git Subtree Management"
        echo ""
        echo "Usage:"
        echo "  ./scripts/manage-subtrees.sh pull [bacowr|sei-x|all]   - Pull updates from upstream"
        echo "  ./scripts/manage-subtrees.sh push [bacowr|sei-x|all]   - Push changes to upstream"
        echo ""
        echo "Examples:"
        echo "  ./scripts/manage-subtrees.sh pull all      # Update both services"
        echo "  ./scripts/manage-subtrees.sh pull bacowr   # Update only BACOWR"
        echo "  ./scripts/manage-subtrees.sh push sei-x    # Push SEI-X changes"
        echo ""
        echo "Current remotes:"
        echo "  BACOWR: $BACOWR_REMOTE"
        echo "  SEI-X:  $SEIX_REMOTE"
        ;;
esac
