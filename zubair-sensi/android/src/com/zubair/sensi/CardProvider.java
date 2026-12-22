package com.zubair.sensi;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;

/** Lends the share card to the app the player picks in the share sheet. Serves that one picture and nothing else. */
public final class CardProvider extends ContentProvider {
    private static final String NAME = "zubair-sensi.png";

    /** A new address each time, so that no app shows an old card from its cache. */
    static Uri uri() { return Uri.parse("content://com.zubair.sensi.card/" + System.currentTimeMillis() + "/" + NAME); }
    static File file(Context c) { return new File(c.getCacheDir(), NAME); }
    private static boolean ours(Uri u) { List<String> p = u.getPathSegments(); return p.size() == 2 && NAME.equals(p.get(1)); }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/png"; }
    @Override
    public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!ours(u) || !"r".equals(mode)) throw new FileNotFoundException(String.valueOf(u));
        return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override
    public Cursor query(Uri u, String[] want, String where, String[] args, String order) {
        String[] cols = want == null ? new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE } : want;
        MatrixCursor c = new MatrixCursor(cols, 1);
        if (!ours(u)) return c;
        Object[] row = new Object[cols.length];
        for (int i = 0; i < cols.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? NAME : OpenableColumns.SIZE.equals(cols[i]) ? (Object) file(getContext()).length() : null;
        c.addRow(row);
        return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int update(Uri u, ContentValues v, String w, String[] a) { return 0; }
    @Override public int delete(Uri u, String w, String[] a) { return 0; }
}
