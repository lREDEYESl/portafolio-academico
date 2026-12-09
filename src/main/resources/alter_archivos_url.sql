-- Permite guardar enlaces externos además de la ruta del archivo subido.

ALTER TABLE archivos
    ALTER COLUMN url TYPE VARCHAR(2000);
