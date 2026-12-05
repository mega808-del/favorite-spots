package app.favoritespots.notebook;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;
public final class PlaceShareProvider extends ContentProvider {
    static final String NAME="favorite-spots-shared.fspshare";
    @Override public boolean onCreate(){return true;}
    private File locate(Uri uri) throws FileNotFoundException {
        List<String> parts=uri.getPathSegments();
        if(parts.size()!=2||!parts.get(0).matches("[0-9a-f-]{36}")||!NAME.equals(parts.get(1)))
            throw new FileNotFoundException();
        File f=new File(new File(getContext().getCacheDir(),"place-share"),parts.get(0)+".fspshare");
        if(!f.isFile())throw new FileNotFoundException();
        return f;
    }
    @Override public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException {
        if(!"r".equals(mode))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(locate(uri),ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri u,String[] columns,String selection,String[] args,String sort){
        final File f;
        try{f=locate(u);}catch(FileNotFoundException ex){return null;}
        String[] cols=columns==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:columns;
        MatrixCursor cursor=new MatrixCursor(cols,1);
        Object[] list=new Object[cols.length];
        for(int i=0;i<cols.length;i++)if(OpenableColumns.DISPLAY_NAME.equals(cols[i]))list[i]=NAME;else if(OpenableColumns.SIZE.equals(cols[i]))list[i]=f.length();
        cursor.addRow(list);return cursor;
    }
    @Override public String getType(Uri uri){return "application/octet-stream";}
    @Override public Uri insert(Uri uri,ContentValues v){throw new UnsupportedOperationException();}
    @Override public int update(Uri uri,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
    @Override public int delete(Uri uri,String s,String[] a){throw new UnsupportedOperationException();}
}
