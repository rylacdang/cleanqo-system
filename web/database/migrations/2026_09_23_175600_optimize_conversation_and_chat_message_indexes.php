<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('chat_messages', function (Blueprint $table) {
            $table->index(['conversation_id', 'id'], 'chat_messages_conversation_id_id_idx');
            $table->index(['conversation_id', 'read_at', 'sender_id'], 'chat_messages_conv_read_sender_idx');

            $table->dropIndex(['conversation_id', 'created_at']);
            $table->dropIndex(['conversation_id', 'sender_id', 'read_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('chat_messages', function (Blueprint $table) {
            $table->dropIndex('chat_messages_conversation_id_id_idx');
            $table->dropIndex('chat_messages_conv_read_sender_idx');

            $table->index(['conversation_id', 'created_at']);
            $table->index(['conversation_id', 'sender_id', 'read_at']);
        });
    }
};
